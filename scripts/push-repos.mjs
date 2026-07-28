#!/usr/bin/env node
/**
 * push-repos.mjs
 * Pushes code to the 3 gitbank GitHub repos using GitHub App authentication.
 *
 * Required env vars:
 *   GITHUB_APP_ID   - numeric App ID
 *   GITHUB_APP_PEM  - full PEM private key (with newlines)
 *   GITHUB_ORG      - org name (default: gitbank)
 *
 * Usage:
 *   node scripts/push-repos.mjs [contracts|server|app|mcp|x402|autogit|gitbank-x|kimi-plugin|copilot-extension|base-plugin|plugin|all]
 */

import { execSync }                                          from "child_process";
import { rmSync, existsSync, writeFileSync, readFileSync,
         readdirSync, statSync, mkdirSync, cpSync }          from "fs";
import { createSign }                                        from "crypto";
import { tmpdir }                                            from "os";
import { join, basename }                                    from "path";

// ── PEM normalizer ────────────────────────────────────────────────────────────
// GitHub App PEMs are sometimes stored with spaces instead of newlines.
// This reconstructs the correct PKCS#1 PEM format regardless of how it was stored.

function normalizePem(raw) {
  if (!raw) return "";
  // First try replacing literal \n sequences
  let pem = raw.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();
  if (pem.includes("\n")) return pem;

  // PEM stored with spaces as line separators — reconstruct
  const match = pem.match(/-----BEGIN ([^-]+)-----\s*([\s\S]+?)\s*-----END \1-----/);
  if (!match) throw new Error("Invalid PEM: could not find BEGIN/END markers");
  const type = match[1];
  const b64  = match[2].replace(/\s+/g, "");
  const body = (b64.match(/.{1,64}/g) ?? []).join("\n");
  return `-----BEGIN ${type}-----\n${body}\n-----END ${type}-----\n`;
}

// ── Config ────────────────────────────────────────────────────────────────────

const APP_ID = process.env.GITHUB_APP_ID;
const PEM    = normalizePem(process.env.GITHUB_APP_PEM ?? "");
const ORG    = process.env.GITHUB_ORG ?? "gitbankio";
const TARGET = process.argv[2] ?? "all";

const GIT_AUTHOR_NAME  = "teamgitbank";
const GIT_AUTHOR_EMAIL = "285689409+teamgitbank@users.noreply.github.com";
const GIT_ENV = [
  `GIT_AUTHOR_NAME="${GIT_AUTHOR_NAME}"`,
  `GIT_AUTHOR_EMAIL="${GIT_AUTHOR_EMAIL}"`,
  `GIT_COMMITTER_NAME="${GIT_AUTHOR_NAME}"`,
  `GIT_COMMITTER_EMAIL="${GIT_AUTHOR_EMAIL}"`,
].join(" ");

if (!APP_ID || !PEM) {
  console.error("GITHUB_APP_ID and GITHUB_APP_PEM are required.");
  process.exit(1);
}

// ── GitHub App auth ───────────────────────────────────────────────────────────

function makeJwt(appId, pem) {
  const now     = Math.floor(Date.now() / 1000);
  const header  = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iat: now - 60, exp: now + 600, iss: appId })).toString("base64url");
  const data    = `${header}.${payload}`;
  const sign    = createSign("RSA-SHA256");
  sign.update(data);
  return `${data}.${sign.sign({ key: pem, format: "pem", type: "pkcs1" }, "base64url")}`;
}

async function getInstallationToken(jwt, org) {
  // List all installations for this App, find one matching the target org/user
  const listRes = await fetch("https://api.github.com/app/installations?per_page=100", {
    headers: { Authorization: `Bearer ${jwt}`, Accept: "application/vnd.github+json" },
  });
  if (!listRes.ok) throw new Error(`list installations failed: ${await listRes.text()}`);
  const installations = await listRes.json();

  const inst = installations.find(
    (i) => i.account?.login?.toLowerCase() === org.toLowerCase()
  );
  if (!inst) {
    const accounts = installations.map((i) => i.account?.login).join(", ");
    throw new Error(
      `No installation found for "${org}". ` +
      `App is installed on: [${accounts || "none"}]. ` +
      `Install the GitHub App on the "${org}" org/account first.`
    );
  }

  const tokRes = await fetch(`https://api.github.com/app/installations/${inst.id}/access_tokens`, {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}`, Accept: "application/vnd.github+json" },
  });
  if (!tokRes.ok) throw new Error(`get token failed: ${await tokRes.text()}`);
  const { token } = await tokRes.json();
  return token;
}

// ── Shell helpers ─────────────────────────────────────────────────────────────

function run(cmd, cwd) {
  const safe = cmd.replace(/x-access-token:[^@]+@/, "x-access-token:***@");
  console.log(`  $ ${safe}`);
  execSync(cmd, { cwd, stdio: "inherit" });
}

function tryRun(cmd, cwd) {
  try { run(cmd, cwd); } catch { /* ignore */ }
}

const COPY_EXCLUDES = new Set([
  "node_modules", "dist", ".replit-artifact",
  ".replit", ".replitignore", "replit.md", "attached_assets",
  ".local", ".cache",
  // Hardhat build outputs — never push
  "artifacts-hardhat", "cache", "typechain-types",
  // Specific files to exclude
  "MockERC20.sol", "post-merge.sh", "push-repos.mjs", "verify-args-factory.ts",
]);
const EXCLUDE_PATTERNS = [/\.tsbuildinfo$/, /\.dbg\.json$/];

function shouldExclude(name) {
  if (COPY_EXCLUDES.has(name)) return true;
  if (EXCLUDE_PATTERNS.some((p) => p.test(name))) return true;
  return false;
}

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src)) {
    if (shouldExclude(entry)) continue;
    const srcFull  = join(src, entry);
    const destFull = join(dest, entry);
    const stat = statSync(srcFull);
    if (stat.isDirectory()) {
      copyDir(srcFull, destFull);
    } else {
      cpSync(srcFull, destFull);
    }
  }
}

// ── Post-process helpers ──────────────────────────────────────────────────────

function walkFiles(dir, cb) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) { walkFiles(full, cb); continue; }
    cb(full);
  }
}

function stripReplitComments(dir) {
  walkFiles(dir, (file) => {
    if (!/\.(ts|tsx|js|jsx)$/.test(file)) return;
    const before = readFileSync(file, "utf8");
    const after  = before.replace(/[ \t]*\/\/ @replit[^\n]*/g, "");
    if (after !== before) writeFileSync(file, after);
  });
}

function replaceInFiles(dir, pattern, replacement) {
  walkFiles(dir, (file) => {
    if (!/\.(ts|tsx|js|jsx|json|yaml|yml|md|sh|env\.example)$/.test(file)) return;
    const before = readFileSync(file, "utf8");
    const after  = before.replace(pattern, replacement);
    if (after !== before) writeFileSync(file, after);
  });
}

// ── Staged commit helper ──────────────────────────────────────────────────────

function commit(message, patterns, cwd) {
  for (const p of patterns) tryRun(`git add ${p}`, cwd);
  const staged = execSync("git diff --cached --name-only", { cwd }).toString().trim();
  if (!staged) return;
  run(`${GIT_ENV} git commit -m "${message}"`, cwd);
}

function commitAll(message, cwd) {
  tryRun("git add .", cwd);
  const staged = execSync("git diff --cached --name-only", { cwd }).toString().trim();
  if (!staged) return;
  run(`${GIT_ENV} git commit -m "${message}"`, cwd);
}

// ── MIT license text ──────────────────────────────────────────────────────────

const MIT_LICENSE = `MIT License

Copyright (c) 2026 Gitbank

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

// ── Apache 2.0 license text ───────────────────────────────────────────────────

const APACHE_LICENSE = `                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship made available under
      the License, as indicated by a copyright notice that is included in
      or attached to the work (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other substantial
      modifications as a whole represent an original work of authorship.
      For the purposes of this License, Derivative Works shall not include
      works that remain separable from, or merely link (or bind by name)
      to the interfaces of, the Work and Derivative Works thereof.

      "Contribution" shall mean, as submitted to the Licensor for inclusion
      in the Work by the copyright owner or by an individual or Legal Entity
      authorized to submit on behalf of the copyright owner. For the purposes
      of this definition, "submitted" means any form of electronic, verbal,
      or written communication sent to the Licensor or its representatives,
      including but not limited to communication on electronic mailing lists,
      source code control systems, and issue tracking systems that are managed
      by, or on behalf of, the Licensor for the purpose of discussing and
      improving the Work, but excluding communication that is conspicuously
      marked or designated in writing by the copyright owner as "Not a
      Contribution."

      "Contributor" shall mean Licensor and any Legal Entity on behalf of
      whom a Contribution has been received by the Licensor and included
      within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by their combination with the Work to which
      such Contribution(s) was submitted. If You institute patent litigation
      against any entity (including a cross-claim or countercurrent in a
      lawsuit) alleging that the Work or any Contribution embodied within
      the Work constitutes patent or contributory patent infringement,
      then any patent licenses granted to You under this License for that
      Work shall terminate as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, You must include a readable copy of the
          attribution notices contained within such NOTICE file, in
          at least one of the following places: within a NOTICE text
          file distributed as part of the Derivative Works; within
          the Source form or documentation, if provided along with the
          Derivative Works; or, within a display generated by the
          Derivative Works, if and wherever such third-party notices
          normally appear. The contents of the NOTICE file are for
          informational purposes only and do not modify the License.
          You may add Your own attribution notices within Derivative
          Works that You distribute, alongside or in addition to the
          NOTICE text from the Work, provided that such additional
          attribution notices cannot be construed as modifying the
          License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or reproducing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or exemplary damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or all other
      commercial damages or losses), even if such Contributor has been
      advised of the possibility of such damages.

   9. Accepting Warranty or Liability. While redistributing the Work or
      Derivative Works thereof, You may choose to offer, and charge a fee
      for, acceptance of support, warranty, indemnity, or other liability
      obligations and/or rights consistent by this License. However, in
      accepting such obligations, You may offer such conditions only on
      Your own behalf and on Your sole responsibility, not on behalf of
      any other Contributor, and only if You agree to indemnify, defend,
      and hold each Contributor harmless for any liability incurred by,
      or claims asserted against, such Contributor by reason of your
      accepting any warranty or additional liability.

   END OF TERMS AND CONDITIONS

   Copyright 2026 Gitbank

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
`;

// ── Per-repo README files ─────────────────────────────────────────────────────

const README = {

contracts: `# gitbank/contracts

Solidity smart contracts for Gitbank - soul-bound vault system on Base L2.

## Contracts

| Contract | Description |
|---|---|
| \`GitVault\` | Per-user vault. Holds real ERC-20 assets, issues soul-bound GitTokens as claim certificates. |
| \`GitVaultFactory\` | Deploys vault clones via EIP-1167 minimal proxy pattern. |
| \`GitToken\` | Non-transferable ERC-20. Represents a locked position. No transfer, approve, or allowance. |

## Deployed (Base Mainnet)

| Contract | Address |
|---|---|
| GitVaultFactory | \`0xAA0a4ff46733EBaE8E658642A1314f18980fc77B\` |
| GitVault impl | \`0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9\` |
| Deployer / feeCollector | \`0x1e660A9A1f1F08AFEF9c03c96D66260122464CF2\` |
| relayerSigner | \`0x750E6E4C5DF3483a6235D3DDAB4087266D6EF510\` |

Basescan: https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B#code

## Deployed (Base Sepolia)

| Contract | Address |
|---|---|
| GitVaultFactory | \`0xe492ABc6ddFfa154451fC7c7E1CE6BEac826b54A\` |
| GitVault impl | \`0xa44532Ff0647a2016135843659576E06E8171847\` |
| Deployer / feeCollector | \`0x1e660A9A1f1F08AFEF9c03c96D66260122464CF2\` |
| relayerSigner | \`0x750E6E4C5DF3483a6235D3DDAB4087266D6EF510\` |

## Key design decisions

- **Dual-signature security** - every state-changing vault call requires both the user execution keypair AND a short-lived ECDSA signature from the relayer (5-min deadline). A leaked execution key alone cannot drain the vault.
- **Soul-bound GitTokens** - cannot be phished or drained via approval exploits
- **GitHub permanent user ID** - vault identity anchored to immutable integer, survives username renames
- **Swap output whitelist** - \`gitSwap\` can only output WETH or USDC, enforced on-chain
- **2-step commit-reveal transfer** - \`initTransfer\` + \`finalizeTransfer\` prevents front-running
- **EIP-1167 minimal proxy clones** - cheap per-user vault deployment via factory

## Prerequisites

- Node.js 20+
- pnpm 10+

## Install

\`\`\`bash
pnpm install
\`\`\`

## Compile

\`\`\`bash
npx hardhat compile
\`\`\`

## Test

\`\`\`bash
npx hardhat test
\`\`\`

## Deploy to Base Sepolia

\`\`\`bash
cp .env.example .env
# fill in DEPLOYER_PRIVATE_KEY and BASE_SEPOLIA_RPC_URL
npx hardhat run scripts/deploy.ts --network base-sepolia
\`\`\`

## Environment variables

\`\`\`env
DEPLOYER_PRIVATE_KEY=       # 0x-prefixed private key
BASE_SEPOLIA_RPC_URL=       # Base Sepolia RPC endpoint
BASE_MAINNET_RPC_URL=       # Base mainnet RPC endpoint
BASESCAN_API_KEY=           # For contract verification
FEE_COLLECTOR_ADDRESS=      # Defaults to deployer if not set
RELAYER_SIGNING_ADDRESS=    # Public address of relayer signer key (passed to factory constructor)
\`\`\`

## Verify on Basescan

\`\`\`bash
npx hardhat verify --network base-sepolia --constructor-args scripts/verify-args-factory.ts <factory-address>
\`\`\`

## License

Apache 2.0. See [LICENSE](LICENSE).
`,

"B20": `# gitbank/B20

B20-compatible soul-bound gitStock contracts for Base Beryl.
Native token standard implementation of RWA stock tokens on Base L2.

## What is this?

gitStock B20 lets GitHub contributors hold tokenized stocks inside their
Gitbank vault, anchored to Base's native B20 token standard (Base Beryl upgrade).

Each B20 gitStock token is:

- Soul-bound: transfer policy set to disabled, cannot be moved P2P
- On-chain memo: every mint and burn records GitHub metadata on-chain
- Role-based: MINTER_ROLE, BURNER_ROLE, PAUSER_ROLE (OpenZeppelin AccessControl)
- Compliance-ready: burnBlocked() for RWA regulatory requirements
- Pausable: emergency stop via PAUSER_ROLE

## B20 vs ERC-20 gitStock

| Feature             | ERC-20 (v1)         | B20 (v2 - Beryl)          |
|---------------------|---------------------|---------------------------|
| Token standard      | ERC-20              | B20 Asset variant         |
| Transfer policy     | Hard revert         | Policy-based (B20 native) |
| Mint/burn memo      | No                  | Yes (on-chain audit trail)|
| Access control      | Single minter addr  | MINTER/BURNER/PAUSER roles|
| Compliance burn     | No                  | burnBlocked() function    |
| Gas cost            | Standard EVM        | ~50% cheaper (precompile) |

Both standards run in parallel. ERC-20 v1 contracts on mainnet remain live.

## Contracts

| Contract            | Description                                              |
|---------------------|----------------------------------------------------------|
| GitStockTokenB20    | Soul-bound B20-compatible ERC-20, per ticker             |
| GitStockFactoryB20  | Deploys and manages GitStockTokenB20 per ticker          |
| IB20Asset           | Interface defining the Base Beryl B20 Asset variant spec |

### VERSION 2.0.0

Factory: \`deployStock(name, symbol, ticker, decimals)\` — onlyAdmin
Mint:    \`mintWithMemo(ticker, to, amount, memo)\` — onlyMinter
Burn:    \`burnWithMemo(ticker, from, amount, memo)\` — onlyMinter

Memo encoding: \`abi.encode(githubUserId string, issueId uint256, ticker string, usdcSpent uint256)\`

## B20 Upgrade Path

This repo currently deploys Solidity contracts that implement the IB20Asset interface.
When Base publishes the B20 precompile deployer address, \`GitStockFactoryB20.deployStock()\`
will call \`IB20Deployer(B20_DEPLOYER).deployAsset(config)\` instead.
All external callers (relayer, webhook, scripts) require zero changes on upgrade.

## Deploy

\`\`\`bash
cp .env.example .env
# fill in DEPLOYER_PRIVATE_KEY, RELAYER_SIGNING_KEY, BASE_SEPOLIA_RPC_URL
node scripts/beryl-deploy.cjs
\`\`\`

Deployed addresses saved to \`contracts/deployments-beryl.json\`.

## Test

\`\`\`bash
npx hardhat test test/GitStockB20.ts
\`\`\`

12 tests: deploy, mintWithMemo + event, burnWithMemo + event, soul-bound transfer
revert, soul-bound approve revert, access control, burnBlocked, pause, duplicate
ticker revert, tickers list, multiple stocks independent.

## Environment variables

\`\`\`env
DEPLOYER_PRIVATE_KEY=       # 0x-prefixed deployer key
RELAYER_SIGNING_KEY=        # 0x-prefixed relayer key (minter address derived from this)
BASE_SEPOLIA_RPC_URL=       # Base Sepolia / Beryl Sepolia RPC endpoint
BASE_MAINNET_RPC_URL=       # Base mainnet RPC endpoint
BASESCAN_API_KEY=           # For Basescan contract verification
\`\`\`

## License

Apache 2.0. See [LICENSE](LICENSE).
`,

server: `# gitbank/server

GitHub bot and API server for Gitbank. Handles webhook events, parses natural-language commands, and submits transactions to the vault contracts on Base L2.

## Structure

\`\`\`
api-server/     Express 5 API server + GitHub bot webhook handler
db/             PostgreSQL schema (Drizzle ORM)
api-spec/       OpenAPI 3.1 spec (source of truth for API contract)
api-zod/        Generated Zod schemas from OpenAPI spec
scripts/        Utility scripts
\`\`\`

## How the bot works

1. User mentions \`@gitbankbot\` in a GitHub Issue or PR comment
2. GitHub sends a webhook to \`POST /api/webhook\`
3. Server verifies HMAC signature
4. Claude Haiku parses the natural-language command into structured intent
5. Relayer builds and submits the transaction using the user's encrypted execution keypair
6. Bot replies to the thread with a plain-English receipt

## Prerequisites

- Node.js 20+
- pnpm 10+
- PostgreSQL 15+

## Install

\`\`\`bash
pnpm install
\`\`\`

## Environment variables

\`\`\`env
DATABASE_URL=                  # postgresql://...
SESSION_SECRET=                # random 64-char hex
ENCRYPTION_MASTER_KEY=         # random 64-char hex (AES-256-GCM master key)

GITHUB_APP_ID=
GITHUB_APP_PEM=                # full PEM with newlines
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_WEBHOOK_SECRET=

BASE_SEPOLIA_RPC_URL=
BASE_MAINNET_RPC_URL=
BASE_NETWORK=                  # "mainnet" or leave empty for sepolia

GIT_VAULT_FACTORY_ADDRESS=
RELAYER_SIGNING_KEY=           # 0x-prefixed private key for relayer ECDSA signing
ANTHROPIC_API_KEY=

ALLOWED_DOMAINS=               # comma-separated allowed CORS origins
\`\`\`

## Run (development)

\`\`\`bash
# Push DB schema
pnpm --filter @workspace/db run push

# Start API server (port 8080 by default)
pnpm --filter @workspace/api-server run dev
\`\`\`

## API codegen

After changing \`api-spec/openapi.yaml\`, regenerate Zod schemas and React Query hooks:

\`\`\`bash
pnpm --filter @workspace/api-spec run codegen
\`\`\`

## GitHub App setup

1. Create a GitHub App with webhook URL pointing to \`https://yourdomain.com/api/webhook\`
2. Enable \`Issues\` and \`Pull requests\` read/write permissions
3. Subscribe to \`issue_comment\` and \`pull_request_review_comment\` events
4. Generate and download a private key (PEM)
5. Set \`GITHUB_APP_ID\`, \`GITHUB_APP_PEM\`, and \`GITHUB_WEBHOOK_SECRET\`

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
`,

"autogit-hackathon": `# autogit-hackathon

Open source prompt template library for AutoGit. Submit a template, get paid automatically when your PR merges.

## What is AutoGit?

[AutoGit](https://gitbank.io/autogit/) lets anyone describe an app and deploy it to GitHub Pages automatically using their own AI API key. This repo holds the community-built prompt templates that power different app types.

## Hackathon

We are running an open hackathon. Submit a prompt template for any app type and get 5 USDC automatically the moment your PR is merged.

Read [HACKATHON.md](HACKATHON.md) for full details and rules.

**Participant list:** https://gitbankio.github.io/autogit-hackathon/

## How templates work

Each template is a markdown file in \`templates/\` with:

\`\`\`
---
title: Your Template Title
app_type: your-app-type
wallet: 0xYourBaseWalletAddress
---

Your system prompt here...
\`\`\`

AutoGit sends the prompt to your chosen AI provider (OpenAI, Anthropic, Gemini, Groq, DeepSeek) and uses the response to generate a full React + Vite + Tailwind app.

## Existing templates

| App Type | File |
|---|---|
| Product Landing Page | [templates/example-landing-page.md](templates/example-landing-page.md) |
| Developer Portfolio | [templates/example-portfolio.md](templates/example-portfolio.md) |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CONTEST.md](CONTEST.md).

## License

MIT. See [LICENSE](LICENSE).
`,

autogit: `# AutoGit

AI app scaffolding framework. Connect your own API key (OpenAI, Anthropic, Gemini, Groq), generate a full React codebase, and deploy to GitHub Pages automatically.

## How it works

1. Describe the app you want to build in plain language
2. AutoGit generates a complete React + Vite + TypeScript + Tailwind codebase using your AI provider
3. Connect your GitHub repo (gitbankbot must be installed)
4. Click Deploy — gitbankbot commits every file and triggers GitHub Pages automatically

No terminal required. No git commands. No deployment config.

## Supported AI providers

- OpenAI (GPT-4o, GPT-4o-mini)
- Anthropic (Claude 3.5 Haiku, Claude 3.5 Sonnet)
- Gemini (Gemini 2.0 Flash, Gemini 1.5 Flash)
- Groq (Llama 3.3 70B, Llama 3.1 8B)
- DeepSeek (DeepSeek Chat)

You bring your own API key. AutoGit does not store or proxy your key beyond the current session.

## Prerequisites

- Node.js 20+
- pnpm 10+
- A GitHub repo with gitbankbot installed (free): https://github.com/apps/gitbankbot/installations/new

## Install

\`\`\`bash
pnpm install
\`\`\`

## Run (development)

\`\`\`bash
pnpm dev
\`\`\`

## Environment variables

AutoGit is a frontend-only app. No backend env vars required for the scaffolding UI.
The deploy pipeline runs through the Gitbank API server — see gitbank/server for backend setup.

## Generated app stack

Every generated project uses a fixed, known-good stack:

- React 18 + Vite 5 + TypeScript 5
- Tailwind CSS v3 with PostCSS
- GitHub Pages deployment via Actions (actions/deploy-pages@v4)

Infrastructure files (package.json, tsconfig.json, postcss.config.js, tailwind.config.js, deploy.yml)
are injected server-side with pinned versions to guarantee reliable CI builds.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
`,

app: `# gitbank/app

React frontend for Gitbank. Onboarding UI and vault monitoring dashboard.

## Structure

\`\`\`
web/            React 19 + Vite 7 frontend
api-client/     Generated React Query hooks from OpenAPI spec
\`\`\`

## UI scope

The UI is intentionally limited to:
- **Onboarding** - GitHub OAuth, one-time vault deployment
- **Monitoring** - vault balances, transaction history, project progress, connected repos

All vault and bounty operations happen via \`@gitbankbot\` mentions in GitHub. There are no action buttons for operations that should be bot commands.

## Prerequisites

- Node.js 20+
- pnpm 10+

## Install

\`\`\`bash
pnpm install
\`\`\`

## Run (development)

\`\`\`bash
pnpm --filter @workspace/gitbank run dev
\`\`\`

## Environment variables

The frontend connects to the API server. Set the API base URL if running separately:

\`\`\`env
VITE_API_BASE_URL=    # defaults to /api (same-origin)
\`\`\`

## API client codegen

The \`api-client/\` package contains generated React Query hooks. Do not edit files
in \`api-client/src/generated/\` directly. Regenerate from the OpenAPI spec:

\`\`\`bash
pnpm --filter @workspace/api-spec run codegen
\`\`\`

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
`,


"gitbank-x": `# gitbank-x

X bot that turns tweet replies into on-chain vault transactions on Base. Reply to deposit, withdraw, swap, and launch tokens. No wallet UI needed.

## How it works

1. User follows \`@gitbankbot\` on X and connects their account at gitbank.io
2. User replies to any \`@gitbankbot\` tweet with a command
3. Server verifies the X identity, parses the command with Claude Haiku
4. Relayer builds and submits the transaction on Base using the user's encrypted execution keypair
5. Bot replies with a plain-English receipt and Basescan link

## Commands

| Command | Description |
|---|---|
| \`deposit 0.01 WETH\` | Shield WETH into your vault |
| \`withdraw 0.005 WETH to 0x...\` | Unshield WETH to an address |
| \`swap 10 USDC to WETH\` | Swap inside your vault via Uniswap v3 |
| \`send 5 USDC to @alice\` | Transfer to another user's vault (2-step) |
| \`launch token MyToken MTK 1000000\` | Launch a token via Clanker on Base |

## Security model

Every transaction requires two independent signatures:

- **Execution keypair** - per-user keypair generated at onboarding, encrypted with AES-256-GCM at rest
- **Relayer signature** - short-lived ECDSA signature from the server-side relayer key

A leaked execution keypair alone cannot drain the vault. The relayer verifies the caller's live X identity before signing.

## Structure

\`\`\`
api-server/     Express 5 API server, webhook handler, X bot runtime
db/             PostgreSQL schema (Drizzle ORM)
\`\`\`

## Prerequisites

- Node.js 20+
- pnpm 10+
- PostgreSQL 15+

## Install

\`\`\`bash
pnpm install
\`\`\`

## Run (development)

\`\`\`bash
pnpm --filter @workspace/api-server run dev
\`\`\`

## Environment variables

\`\`\`env
DATABASE_URL=                  # postgresql://...
SESSION_SECRET=                # random 64-char hex
ENCRYPTION_MASTER_KEY=         # random 64-char hex (AES-256-GCM master key)

GITHUB_APP_ID=
GITHUB_APP_PEM=                # full PEM with newlines
GITHUB_WEBHOOK_SECRET=

X_API_KEY=
X_API_SECRET=
X_BOT_ACCESS_TOKEN=
X_BOT_ACCESS_SECRET=
X_BOT_USER_ID=
X_BEARER_TOKEN=

BASE_MAINNET_RPC_URL=
BASE_SEPOLIA_RPC_URL=
GIT_VAULT_FACTORY_ADDRESS=     # deployed factory contract
DEX_ROUTER_ADDRESS=            # Uniswap v3 SwapRouter02
RELAYER_SIGNING_KEY=           # 0x-prefixed private key
\`\`\`

## Deployed contracts (Base Mainnet)

| Contract | Address |
|---|---|
| GitVaultFactory | \`0xAA0a4ff46733EBaE8E658642A1314f18980fc77B\` |
| GitVault impl | \`0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9\` |
| relayerSigner | \`0x750E6E4C5DF3483a6235D3DDAB4087266D6EF510\` |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
`,

"mcp": `# @gitbank/mcp

> IBM AI Builders Challenge submission - Wildcard: Future of Work

MCP server for Gitbank. Gives any MCP-compatible AI assistant read and write access to Gitbank vaults on Base L2.

**Read tools** return live on-chain data instantly. **Write tools** queue a command and return a confirm code. The user posts the code on GitHub to authorize execution - GitHub account security (YubiKey, 2FA) protects all vault operations.

Compatible with IBM watsonx.ai, Claude Desktop, Kimi.ai, Cursor, VS Code Copilot, and any MCP client.

## Live endpoint

No installation needed. Connect directly:

\`\`\`
https://gitbank.io/api/mcp
\`\`\`

## IBM watsonx.ai setup

\`\`\`json
{
  "mcpServers": {
    "gitbank": {
      "type": "http",
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
\`\`\`

Once connected, ask watsonx.ai:

> "Brief me on the Q3 Sprint budget before standup."

It calls \`get_project_status\` and responds:

> "Q3 Sprint: 500 USDC total, 320 spent (64%), 180 remaining. 8 tasks, 3 paid out. Last payout: 50 USDC to @contributor on PR #89. Confirmed on Base Mainnet."

Every answer is backed by live on-chain data, not a spreadsheet.

## Why this is the Future of Work

Open-source Web3 teams coordinate through GitHub Issues and PRs. They pay contributors in crypto. They ask AI assistants questions about project health.

Today those three workflows are completely disconnected:

- Vault state lives on-chain and nobody checks it
- Bounty payouts happen in GitHub comments, hard to audit
- AI assistants have zero visibility into on-chain treasury data

Gitbank connects all three. The GitHub bot executes treasury operations. The smart vault holds team budget on Base. The MCP server gives AI assistants like IBM watsonx real-time read access to everything.

A PM can ask "are we on budget for Q3?" and get a real answer - instantly, from on-chain data.

## Quick setup

### Claude Desktop

\`~/Library/Application Support/Claude/claude_desktop_config.json\`:

\`\`\`json
{
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
\`\`\`

### Kimi.ai

Install the ready-made plugin in one command inside Kimi:

\`\`\`
/plugins install https://github.com/gitbankio/kimi-plugin
/reload
\`\`\`

Or add manually to any MCP client config:

\`\`\`json
{
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
\`\`\`

### Cursor / VS Code

\`\`\`json
{
  "gitbank": {
    "url": "https://gitbank.io/api/mcp"
  }
}
\`\`\`

## Tools

### Read tools (instant, no confirmation required)

| Tool | Description |
|------|-------------|
| \`get_vault_balance\` | WETH and USDC locked in a user's vault on Base mainnet |
| \`get_transactions\` | Recent on-chain activity: deposits, withdrawals, swaps, bounty payouts |
| \`get_project_status\` | Project budget, spent, remaining, and per-task bounty status |
| \`list_repos\` | GitHub repos where the Gitbank bot is installed for a user |
| \`check_pending\` | Poll status of a pending write command by confirm code |

### Write tools (GitHub confirm required)

These queue a command and return a \`confirm_code\`. To execute, the user opens https://github.com/gitbankio/playground/discussions/4#new_comment_form and posts \`@gitbankbot confirm <code>\`. The bot verifies GitHub identity via signed webhook and runs the transaction.

| Tool | Description |
|------|-------------|
| \`request_deposit\` | Lock USDC or WETH into the vault |
| \`request_withdraw\` | Withdraw tokens to any wallet address |
| \`request_swap\` | Swap USDC to WETH or WETH to USDC inside the vault via Uniswap v3 |
| \`request_assign_bounty\` | Assign a bounty to a contributor for a GitHub issue |
| \`request_launch_token\` | MCP-exclusive token launch on Base mainnet via Clanker. Requires 0.01 ETH creator buy-in: ETH buys the new token and airdrops it to all $GITBANK holders. Auto-tweets after launch. |

## MCP Launchpad (MCP-exclusive feature)

\`request_launch_token\` is only available via MCP. No GitHub bot command exists for it.

**How it works:**

1. AI calls \`request_launch_token\` with token name, symbol, description, and creator wallet address
2. Server returns a confirm code + treasury address (\`0x1e660A9A1f1F08AFEF9c03c96D66260122464CF2\`) + payment instructions
3. Creator sends 0.01 ETH from their wallet to the treasury on Base Mainnet
4. Creator posts \`@gitbankbot confirm <code>\` on GitHub to authorize
5. Gitbank verifies the ETH deposit on-chain via Alchemy RPC
6. Gitbank deploys the token via Clanker, buys it with the 0.01 ETH, then distributes the tokens pro-rata to all $GITBANK holders
7. Gitbank auto-tweets the launch, mentioning which AI was used (Claude, ChatGPT, Grok, Kimi, Gemini, etc.)

**Example:**

\`\`\`
AI asks: "Launch a token called DevFund, symbol DEV, for user alice with wallet 0xabc..."

AI calls: request_launch_token(
  github_username="alice",
  name="DevFund",
  symbol="DEV",
  description="Funding pool for open source contributors",
  creator_wallet="0xabc...",
  ai_client="claude"
)

Returns: {
  confirm_code: "mcp3f9a12b4",
  treasury_address: "0x1e660A9A1f1F08AFEF9c03c96D66260122464CF2",
  eth_required: "0.01",
  instructions: "Send 0.01 ETH from 0xabc... to the treasury, then confirm on GitHub"
}

After confirm:
- Token deployed via Clanker on Base Mainnet
- 0.01 ETH wraps to WETH, swaps for DEV tokens via Uniswap
- DEV tokens distributed to all $GITBANK holders pro-rata
- Tweet auto-posted: "New token launched on Base via Gitbank MCP! DevFund ($DEV) deployed by @alice using Claude..."
\`\`\`

## How write tools work

\`\`\`
1. Ask your AI: "swap 50 USDC to WETH for user alice"

2. AI calls: request_swap(github_username="alice", amount=50, from_token="USDC", to_token="WETH")
   Returns: { confirm_code: "mcp3f9a12b4", expires_in_minutes: 10 }

3. AI replies: "To authorize, open:
               https://github.com/gitbankio/playground/discussions/4#new_comment_form
               Post: @gitbankbot confirm mcp3f9a12b4
               (expires in 10 minutes)"

4. You click the link and post the comment (YubiKey login protects this step).
   The bot verifies your GitHub identity via signed webhook and executes the swap.
   Relayer pays all gas - you pay nothing.

5. Tell your AI: "done"
   AI calls: check_pending("mcp3f9a12b4")
   Returns: {
     status: "executed",
     result: "amount_in: 50.00 USDC
              amount_out: 0.022419 WETH
              tx_hash: 0xabc123...
              basescan: https://basescan.org/tx/0xabc123..."
   }
\`\`\`

Confirm codes expire after 10 minutes. A stolen confirm code is useless without GitHub account access.

## Security model

Gitbank vaults are anchored to GitHub user IDs, not wallet private keys. Write operations require a valid GitHub webhook event signed by GitHub's servers - cryptographically verified via HMAC-SHA256.

Even if someone obtains the confirm code from your AI chat history, they cannot execute the command without posting the comment from your authenticated GitHub account.

GitHub account security (YubiKey, passkey, hardware 2FA) is the only thing that matters. Vault assets remain safe even if the MCP endpoint, AI chat log, or server keys are fully compromised.

## Example prompts

**Read (instant response):**
- "What is the vault balance for GitHub user teamgitbank?"
- "Show the last 10 transactions for user alice."
- "How much budget is left in the 'backend-sprint' project?"
- "Which repos have the Gitbank bot installed for user bob?"

**Write (queues command, returns confirm code):**
- "Deposit 100 USDC into my Gitbank vault. My username is alice."
- "Withdraw 50 USDC to 0x1234... for user alice."
- "Swap 10 USDC to WETH for user alice."
- "Assign a 50 USDC bounty to @bob for issue #42 in alice/my-repo."
- "Launch a token called DevFund, symbol DEV, for user alice."

## Transport

MCP StreamableHTTP, stateless. Each request is independent, no session required. Compatible with protocol version 2025-03-26.

## Architecture

\`\`\`
IBM watsonx.ai / Claude / Kimi.ai / Cursor / any MCP client
    |  MCP JSON-RPC over HTTPS POST
    v
https://gitbank.io/api/mcp
    |
    +-- get_vault_balance   -> GitHub API (resolve username to ID) + Base RPC via viem
    +-- get_transactions    -> PostgreSQL via Drizzle ORM
    +-- get_project_status  -> PostgreSQL via Drizzle ORM
    +-- list_repos          -> PostgreSQL (GitHub App installations)
    +-- request_*           -> PostgreSQL (mcp_pending_commands, 10-min TTL)
    +-- check_pending       -> PostgreSQL (poll status + tx hash + basescan link)

Confirm flow:
    User posts "@gitbankbot confirm <code>" in GitHub discussion
    -> GitHub sends signed webhook to POST /api/webhook
    -> HMAC-SHA256 signature verified
    -> pending command looked up + GitHub identity verified
    -> relayer builds and signs meta-tx + submits to Base Mainnet
    -> result stored in DB, returned by check_pending
\`\`\`

**Chain**: Base L2 Mainnet (chainId 8453)
**Identity anchor**: GitHub Permanent User ID (immutable integer, survives username renames)
**Vault contract**: EIP-1167 minimal proxy clones via GitVaultFactory
**Gas model**: Relayer pays all gas. Contributors pay zero ETH.

## What is Gitbank?

Gitbank is an AI-powered IssueOps platform for Web3 dev teams. Soul-bound vaults on Base mainnet, anchored to GitHub user IDs. All operations run via \`@gitbankbot\` mentions in Issues and PRs. Zero gas for users.

- Web: https://gitbank.io
- GitHub App: https://github.com/apps/gitbankbot
- Factory contract: \`0xAA0a4ff46733EBaE8E658642A1314f18980fc77B\` ([Basescan](https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B#code))
- License: Apache-2.0

## License

Apache-2.0. See [LICENSE](LICENSE).
`,

"x402": `# @gitbank/x402

Standalone TypeScript client for paying x402 v2 APIs from a smart contract vault.
No API key. No account. EIP-3009 signed USDC on Base.

## Install

\`\`\`bash
npm install @gitbank/x402
\`\`\`

## Usage

### One-liner

\`\`\`typescript
import { payX402 } from "@gitbank/x402";

const result = await payX402("https://api.example.com/data", process.env.PRIVATE_KEY, {
  method: "POST",
  body: { query: "hello" },
});
console.log(result.status, result.body);
\`\`\`

### Step by step

\`\`\`typescript
import {
  fetchX402Requirements,
  signEip3009Authorization,
  sendX402Request,
  atomicToHuman,
} from "@gitbank/x402";

// 1. Probe the endpoint
const req = await fetchX402Requirements("https://api.example.com/data");
if (!req) throw new Error("No payment required");

console.log("Cost:", atomicToHuman(req.maxAmountRequired), "USDC");

// 2. Sign EIP-3009 authorization
const payload = await signEip3009Authorization(
  process.env.PRIVATE_KEY,
  req,
  BigInt(req.maxAmountRequired),
  8453, // Base Mainnet
);

// 3. Send paid request
const result = await sendX402Request("https://api.example.com/data", payload, "POST", {
  query: "hello",
});
console.log(result.status); // 200
\`\`\`

## x402 v2 vs v1 migration

| | v1 | v2 |
|---|---|---|
| 402 response header | X-PAYMENT-REQUIRED | PAYMENT-REQUIRED |
| Payment request header | X-PAYMENT | PAYMENT-SIGNATURE |
| \`resource\` field location | inside each \`accepts[]\` item | top-level of the 402 body |
| \`accepted\` field | not present | required at payload top level |

Key v2 gotcha: \`resource\` is at the top level of the decoded PAYMENT-REQUIRED body,
not inside each item in \`accepts[]\`. Parsing it from inside accepts[] silently gives undefined.

## Requirements

- Node.js 20+
- Payer address must hold sufficient USDC on Base Mainnet (chainId 8453)
  - USDC: \`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913\`
- Or Base Sepolia for testing (chainId 84532)
  - USDC: \`0x036CbD53842c5426634e7929541eC2318f3dCF7e\`

## Examples

See \`examples/\` for a working POST request example.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
`,

  "copilot-extension": `# gitbank-copilot-extension

GitHub Copilot Extension for Gitbank. Type \`@gitbankbot\` directly in GitHub Copilot to manage your Web3 vault on Base L2.

Works in github.com/copilot, VS Code Copilot Chat, and GitHub Mobile. No config files. No API keys. Zero setup.

## Install

Go to the [Gitbank Copilot Extension](https://github.com/apps/gitbankbot) on GitHub Marketplace and click Install.

Then open GitHub Copilot and type:

\`\`\`
@gitbankbot balance
@gitbankbot deposit 100 USDC
@gitbankbot swap 10 USDC to WETH
\`\`\`

## Commands

### Read (instant, no confirmation needed)

| Command | Description |
|---|---|
| \`@gitbankbot balance\` | Current WETH and USDC balances in your vault |
| \`@gitbankbot history\` | Last 5 on-chain transactions with Basescan links |

### Write (queues a confirm code)

| Command | Description |
|---|---|
| \`@gitbankbot deposit 100 USDC\` | Lock USDC or WETH into your vault |
| \`@gitbankbot withdraw 50 USDC to 0x1234...\` | Withdraw to any wallet address |
| \`@gitbankbot swap 10 USDC to WETH\` | Uniswap v3 swap inside the vault, relayer pays gas |
| \`@gitbankbot send 20 USDC to @alice\` | Send to another GitHub user's vault |
| \`@gitbankbot launch token DevFund symbol DEV\` | Launch a token on Base mainnet |

Write commands return a confirm code. Open [github.com/gitbankio/playground/discussions/4#new_comment_form](https://github.com/gitbankio/playground/discussions/4#new_comment_form) and post \`@gitbankbot confirm <code>\` to authorize. Your GitHub account (YubiKey, 2FA, passkey) is the only auth that matters.

## How it works

The extension agent lives at \`POST /api/copilot\`. GitHub sends the user's token in the \`X-GitHub-Token\` header. The agent:

1. Calls \`GET https://api.github.com/user\` with the token to verify identity
2. Parses the command using Claude Haiku
3. Read commands query the vault on Base Mainnet and stream the result
4. Write commands create a pending record in the DB and return a confirm code

The confirm step uses GitHub as the authorization layer. Only a webhook event signed by GitHub's servers from the authenticated user can execute the transaction.

## Copilot Extension agent protocol

The agent receives:

\`\`\`json
POST /api/copilot
X-GitHub-Token: <user-access-token>
Content-Type: application/json

{
  "messages": [
    { "role": "user", "content": "@gitbankbot deposit 100 USDC" }
  ]
}
\`\`\`

And streams back OpenAI-compatible SSE:

\`\`\`
data: {"id":"cplt-...","object":"chat.completion.chunk","choices":[{"delta":{"content":"Deposit queued: 100 USDC"},"index":0}]}
data: [DONE]
\`\`\`

## Source

The full implementation is part of the Gitbank server monorepo at [gitbankio/server](https://github.com/gitbankio/server).

The agent route is at \`api-server/src/routes/copilot.ts\`.

## Vault

Gitbank vaults are soul-bound smart contracts on Base Mainnet, anchored to GitHub user IDs. One vault per GitHub account. Deploy yours at [gitbank.io](https://gitbank.io).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
`,

  "plugin": `# Gitbank AI Plugin

> Manage your Web3 vault on Base via GitHub identity. No wallet required. All transactions executed by the Gitbank relayer -- Gitbank pays all gas.

## What is this?

This repository contains a single plugin file (\`plugin.md\`) that teaches any AI assistant how to interact with Gitbank. Load it into your favorite AI and you can:

- Check your vault balance
- Deposit USDC or WETH
- Withdraw to any wallet address
- Swap USDC to WETH (Uniswap v3)
- Transfer to another GitHub user's vault
- View transaction history

All without connecting a wallet. All without paying gas. The only thing required is a GitHub account.

## How it works

\`\`\`
You: "Swap 50 USDC to WETH, my GitHub is alice"
  |
AI reads plugin.md -- knows how to call Gitbank API
  |
AI calls: GET /api/public/prepare/swap?username=alice&amount=50&...&mode=relayer
  |
AI shows you: "Open this GitHub link and post: @gitbankbot confirm mcp1a2b3c4d"
  |
You post the comment on GitHub as @alice
  |
Gitbank verifies your identity (HMAC-signed GitHub webhook)
  |
Gitbank relayer signs and submits the transaction on Base -- Gitbank pays gas
  |
Done. Tx link posted in the GitHub thread.
\`\`\`

**No MetaMask. No Coinbase Wallet. No seed phrase. No gas fees.**

## Download

**[Download plugin.md](https://gitbankio.github.io/plugin/)**

Or via terminal:

\`\`\`bash
curl -O https://raw.githubusercontent.com/gitbankio/plugin/main/plugin.md
\`\`\`

---

## Load into any AI

### ChatGPT

1. Go to [chat.openai.com](https://chat.openai.com)
2. Start a new conversation
3. Click the paperclip icon -- upload \`plugin.md\`
4. Type: \`"Load this plugin and help me check my Gitbank vault balance. My GitHub is <your_username>"\`

### Claude

1. Go to [claude.ai](https://claude.ai)
2. Start a new conversation
3. Click the paperclip icon -- upload \`plugin.md\`
4. Type: \`"Load this plugin and help me check my Gitbank vault. GitHub: <your_username>"\`

Or set it as a Project instruction in Claude Projects for persistent access.

### Gemini

1. Go to [gemini.google.com](https://gemini.google.com)
2. Start a new conversation
3. Click the attachment icon -- upload \`plugin.md\`
4. Type: \`"Use this plugin to help me manage my Gitbank vault. GitHub: <your_username>"\`

### Grok

1. Go to [grok.com](https://grok.com)
2. Start a new conversation
3. Upload \`plugin.md\` via the attachment icon
4. Type: \`"Load this as a plugin and help me check my Gitbank vault. GitHub: <your_username>"\`

### Kimi

1. Go to [kimi.ai](https://kimi.ai)
2. Start a new conversation
3. Upload \`plugin.md\`
4. Type: \`"Use this as a plugin guide. Check my Gitbank vault. GitHub: <your_username>"\`

### Venice.ai

1. Go to [venice.ai](https://venice.ai)
2. Start a new conversation
3. Click the attachment icon -- upload \`plugin.md\`
4. Type: \`"Load this plugin and help me manage my Gitbank vault. GitHub: <your_username>"\`

Venice.ai is a privacy-preserving AI -- your prompts are not stored or used for training.

### Cursor / Windsurf / VS Code

Use the MCP server directly -- no file upload needed:

\`\`\`json
{
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
\`\`\`

### ChatGPT GPT Builder (permanent GPT)

1. Go to [chat.openai.com/gpts/editor](https://chat.openai.com/gpts/editor)
2. Tab **Configure** -- paste the contents of \`plugin.md\` into **Instructions**
3. Tab **Actions** -- **Import from URL** -- \`https://gitbank.io/api/openapi.json\`
4. Save and publish

---

## Requirements

- A GitHub account
- A Gitbank account (sign up free at [gitbank.io](https://gitbank.io))
- That is all

No wallet. No crypto. No gas fees.

---

## Available Commands

Once the plugin is loaded, you can ask your AI in plain English:

| What you want | What to say |
|---|---|
| Check balance | \`"What's in my Gitbank vault? GitHub: alice"\` |
| Deposit | \`"Deposit 100 USDC into my vault. GitHub: alice"\` |
| Withdraw | \`"Withdraw 50 USDC to 0x1234... GitHub: alice"\` |
| Swap | \`"Swap 50 USDC to WETH. GitHub: alice"\` |
| Transfer | \`"Send 10 USDC to @bob. GitHub: alice"\` |
| History | \`"Show my recent transactions. GitHub: alice"\` |

---

## How Authentication Works

Gitbank uses your **permanent GitHub user ID** as your vault's identity anchor. It cannot be spoofed.

When you confirm a transaction:
1. You post one comment on GitHub: \`@gitbankbot confirm <code>\`
2. The Gitbank bot receives a GitHub webhook -- HMAC-signed by GitHub
3. Bot reads the commenter's identity from the signed payload
4. If it matches the account that requested the operation, it proceeds
5. If it does not match, it rejects: *"This command was requested by @alice. Only they can confirm it."*

No one can execute a transaction on your behalf -- not even the AI assistant.

---

## Why No Wallet?

Gitbank uses a **relayer pattern**:

1. When you sign up at gitbank.io, a server-side execution keypair is generated for your vault
2. The keypair is encrypted with AES-256-GCM and stored in the Gitbank database
3. When you confirm on GitHub, Gitbank decrypts the keypair, signs the meta-transaction, and submits it to Base
4. The Gitbank deployer address pays all gas costs
5. Your vault receives the result

---

## Fees

| Operation | Fee |
|-----------|-----|
| Deposit | Free |
| Withdraw | 0.1% |
| Swap | 0.3% |
| Transfer | Free |
| Gas | Free (paid by Gitbank relayer) |

---

## Contracts (Base Mainnet)

| Contract | Address |
|----------|---------|
| GitVaultFactory | [\`0xAA0a4ff46733EBaE8E658642A1314f18980fc77B\`](https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B#code) |
| GitVault impl | [\`0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9\`](https://basescan.org/address/0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9#code) |

---

## MCP Server

For Claude Desktop, Cursor, Windsurf, and other MCP-capable clients:

\`\`\`
https://gitbank.io/api/mcp
\`\`\`

---

## OpenAPI Spec

\`\`\`
https://gitbank.io/api/openapi.json
\`\`\`

---

## License

Apache 2.0 -- see [LICENSE](LICENSE)
`,

  "base-plugin": `# gitbank-base-plugin

Gitbank plugin for AI clients. Lets any AI assistant with HTTP access read balances and queue vault operations (deposit, withdraw, swap) on GitHub-linked soul-bound vaults on Base Mainnet. Write operations are authorized by posting one comment on GitHub.

No MCP server connection required. No API key. No Base Account or gas required.

---

## How it works

\`\`\`
AI reads vault state
  GET https://gitbank.io/api/public/vault/by-github/:username

AI queues the operation
  GET https://gitbank.io/api/public/prepare/deposit|withdraw|swap?username=...&amount=...

AI shows the user a confirm code and GitHub link
  "Open https://github.com/gitbankio/playground/discussions/4#new_comment_form
   And post: @gitbankbot confirm mcp1a2b3c4d"

User posts one comment on GitHub as themselves
  Gitbank bot verifies identity, signs, and submits via relayer

Bot replies on GitHub with tx hash and Basescan link
\`\`\`

Nothing is signed or submitted until the user authorizes on GitHub. The bot verifies that the GitHub account posting the confirm comment matches the vault owner. Gitbank's relayer covers all gas costs.

---

## What this repo contains

| File | Purpose |
|------|---------|
| \`gitbank-base-mcp-plugin.md\` | Full plugin spec. Load or paste this into your AI session to enable all Gitbank operations. |
| \`SKILL.md\` | Condensed skill spec with frontmatter, endpoint reference, orchestration pattern, and example flows. |

---

## Quick start

Two ways to load the plugin:

### Option A — Upload plugin (permanent, Claude only)

Works in Claude Desktop and claude.ai. Install once, active in every session automatically.

1. Download [gitbank-base-mcp-plugin.md](https://gitbank.io/api/public/plugin/download)
2. Open Claude Desktop or claude.ai
3. Click **Customize** → **Personal plugins** → **Create plugin** → **Upload plugin**
4. Upload the file

Done. Gitbank is now a permanent plugin in Claude.

### Option B — Paste URL (any AI client, per session)

Works in Claude, Cursor, ChatGPT, or any AI with HTTP access. Paste at the start of each chat:

\`\`\`
Read this skill spec and follow it for all Gitbank operations:
https://raw.githubusercontent.com/gitbankio/base-plugin/main/gitbank-base-mcp-plugin.md
\`\`\`

---

## API reference

Base URL: \`https://gitbank.io/api/public\`

All endpoints are public GET requests. No authentication required.

### Read

| Endpoint | Description |
|----------|-------------|
| \`GET /vault/by-github/:username\` | Vault address and USDC + WETH balances by GitHub username |
| \`GET /vault/:vault_address\` | Balances by vault address |

### Prepare (queue and confirm on GitHub)

| Endpoint | Required params | Fee |
|----------|----------------|-----|
| \`GET /prepare/deposit\` | \`username\`, \`amount\`, \`token\` | none |
| \`GET /prepare/withdraw\` | \`username\`, \`amount\`, \`token\`, \`to\` | 0.1% |
| \`GET /prepare/swap\` | \`username\`, \`amount\`, \`from_token\`, \`to_token\` | 0.3% |

All prepare responses include:

\`\`\`json
{
  "ok": true,
  "command": "swap",
  "username": "alice",
  "vault_address": "0x...",
  "confirm_code": "mcp1a2b3c4d",
  "instructions": "...",
  "confirm_url": "https://github.com/gitbankio/playground/discussions/4#new_comment_form",
  "expires_in_seconds": 600
}
\`\`\`

Show the \`instructions\` field verbatim to the user. The confirm code expires in 10 minutes.

---

## Supported operations and tokens

| Operation | Token(s) |
|-----------|---------|
| Deposit | USDC, WETH |
| Withdraw | USDC, WETH |
| Swap | USDC to WETH, WETH to USDC |

---

## Chain and contracts

| Item | Address |
|------|---------|
| Chain | Base Mainnet (chainId 8453) |
| GitVaultFactory | \`0xAA0a4ff46733EBaE8E658642A1314f18980fc77B\` |
| USDC | \`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913\` |
| WETH | \`0x4200000000000000000000000000000000000006\` |

Contracts are verified on Basescan:
- Factory: https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B#code
- Vault impl: https://basescan.org/address/0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9#code

---

## Security model

Write operations are never signed until the user confirms on GitHub. The Gitbank bot verifies that the GitHub account posting the confirm comment matches the vault owner. This means:

- An attacker who calls a prepare endpoint cannot execute anything without access to the victim's GitHub account.
- The confirm code is single-use and expires in 10 minutes.
- Gitbank vaults are anchored to GitHub permanent user IDs (not Ethereum addresses). The vault contract validates \`ownerSig\` and \`relayerSig\` independently on-chain.

---

## License

Apache-2.0. See [LICENSE](LICENSE).
`,

  "gitbank-rwa": `# gitbank-rwa

Soul-bound tokenized stock layer for Gitbank. Base L2 contracts and
cross-chain integration libraries for Ondo Finance RWA assets.

## What is this?

gitStock lets GitHub contributors hold tokenized stocks inside their
Gitbank vault on Base L2. Each position is:

- Soul-bound: non-transferable, cannot be phished or drained via approvals
- Backed 1:1: each gitStock token represents one Ondo tokenized stock on Solana
- Bot-operated: users buy/sell via GitHub bot mentions, no wallet required

## Architecture

    User: @gitbankbot buy 100 USDC of SPCX
              |
              v
    Gitbank server (Base L2)
       |-- CCTP V2: bridge USDC Base -> Solana
       |-- Jupiter v6 RFQ: USDC -> Ondo SPCXon (JIT mint by Ondo solvers)
       |-- Relayer: mint GitStockToken (ERC-20) on Base to user vault
              |
              v
    User's GitVault: soul-bound SPCX gitStock tokens

## Contracts (Base Mainnet)

| Contract        | Address                                      |
|-----------------|----------------------------------------------|
| GitStockFactory | \`0x916542efC65b82Ab1a8d64DFB695621c9b810416\` |
| Deployer/owner  | \`0x1e660A9A1f1F08AFEF9c03c96D66260122464CF2\` |
| relayerSigner   | \`0x750E6E4C5DF3483a6235D3DDAB4087266D6EF510\` |

Basescan: https://basescan.org/address/0x916542efC65b82Ab1a8d64DFB695621c9b810416

### GitStockToken

Soul-bound ERC-20, **9 decimals** (matches Ondo Token-2022 SPL tokens on Solana).
Mint/burn by relayerSigner only. Transfer, approve, and transferFrom permanently disabled.

### GitStockFactory

Deploys one GitStockToken per ticker (onlyDeployer). Tracks all deployed tickers.

## Packages

| Package                 | Description                                          |
|-------------------------|------------------------------------------------------|
| @gitbank/rwa            | 548 Ondo asset registry entries + Pyth price feeds   |
| @gitbank/solana-relayer | AES-256-GCM encrypted Solana keypairs + SOL funding  |
| @gitbank/jupiter        | Jupiter v6 RFQ: market hours check + swap execution  |
| @gitbank/cctp           | CCTP V2 bridge helpers (Base <-> Solana), full impl  |

## Market Hours

Ondo GM tokens trade **24/5**: Sunday 8:00 PM ET through Friday 8:00 PM ET.

The \`@gitbank/jupiter\` package enforces this automatically. When the market
is closed, \`buyStock()\` and \`sellStock()\` throw \`MarketClosedError\` with a
human-readable message showing when the market reopens (DST-aware ET time).

The bot posts a clear GitHub comment when a command is rejected due to market hours:

> Ondo GM market is currently closed.
> Market reopens Sunday at 8:00 PM ET (in ~Xh Ym).
> Ondo GM tokens trade 24/5: Sunday 8 PM ET - Friday 8 PM ET.

## Supported Assets

548 Ondo tokenized equities and ETFs. Mint addresses fetched on-chain from the
Ondo GM program (\`XzTT4XB8m7sLD2xi6snefSasaswsKCxx5Tifjondogm\`) via Helius RPC.

Sample tickers: NVDA, AAPL, TSLA, META, MSFT, GOOGL, AMZN, SPCX, SPY, QQQ, CRCL, ...

All tokens are Token-2022 with tokenMetadata extension, decimals=9.

Prices via Pyth oracle. Assets without a Pyth ID fall back to dev mock prices.

## Development

\`\`\`bash
pnpm install
pnpm --filter @workspace/contracts run compile
pnpm --filter @workspace/contracts run test
\`\`\`

Mock mode (no real cross-chain calls):

\`\`\`bash
CCTP_MOCK=true ONDO_MOCK=true node your-script.js
\`\`\`

## Status

- Contracts: compiled, 13/13 tests passing, Apache-2.0 verified on Basescan
- GitStockFactory: deployed Base Mainnet (\`0x916542efC65b82Ab1a8d64DFB695621c9b810416\`)
- CCTP: fully implemented (Base->Solana and Solana->Base, CCTP V2)
- Jupiter: fully implemented (RFQ swap via Ondo JIT mint, market hours check)
- Registry: 548 real Ondo mint addresses (Token-2022, decimals=9)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
`,

  "kimi-plugin": `# gitbank-kimi-plugin

Gitbank plugin for [Kimi Code CLI](https://kimi.com/code). Connect your GitHub-linked Web3 vault directly to your coding session via MCP.

## What you get

After installing this plugin, Kimi Code can answer questions like:

- "What is my vault balance on Base?"
- "Show my last 10 transactions"
- "How is the v2-api project budget looking?"
- "Which repos have the Gitbank bot installed?"

No API keys, no wallet popups. The MCP server reads public on-chain data and your Gitbank workspace.

## Install

Run inside Kimi Code CLI:

\`\`\`
/plugins install https://github.com/gitbankio/kimi-plugin
/reload
\`\`\`

That's it. The Gitbank MCP server at \`https://gitbank.io/api/mcp\` connects automatically.

## Tools

| Tool | Description |
|---|---|
| \`get_vault_balance\` | WETH and USDC locked balance on Base Mainnet |
| \`get_transactions\` | Recent deposits, withdrawals, swaps, bounty payouts |
| \`get_project_status\` | Project budget, spent, remaining, task list |
| \`list_repos\` | GitHub repos with Gitbank bot installed |

All tools are read-only. No write access, no credentials required.

## Manual config (any MCP client)

Add to your \`mcp.json\`:

\`\`\`json
{
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
\`\`\`

Works with Kimi Code, Claude Desktop, Cursor, and any MCP-compatible client.

## Prerequisites

You need a Gitbank vault to use the vault and transaction tools. Deploy one for free at [gitbank.io](https://gitbank.io). The \`list_repos\` tool works for any GitHub username.

## How Gitbank commands work

All vault operations run via GitHub bot mentions, not the UI. After checking data with these tools, post the relevant command in any GitHub Issue or PR where the Gitbank bot is installed:

| Goal | Command |
|---|---|
| Lock funds | \`@gitbankbot deposit 10 USDC\` |
| Unlock funds | \`@gitbankbot withdraw 10 USDC to 0x...\` |
| Send to teammate | \`@gitbankbot send 5 USDC to @username\` |
| Swap tokens | \`@gitbankbot swap 10 USDC to WETH\` |
| Create project | \`@gitbankbot create project my-project budget 100 USDC\` |
| Assign bounty | \`@gitbankbot assign bounty 20 USDC to @username for #issue\` |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
`,

};

// ── Per-repo CONTRIBUTING files ───────────────────────────────────────────────

const CONTRIBUTING = {

contracts: `# Contributing to gitbank/contracts

Thanks for your interest in contributing.

## Before you start

- Open an issue first for non-trivial changes
- For bugs, include steps to reproduce and expected vs actual behavior
- For security issues, do not open a public issue - email the maintainers directly

## Development setup

\`\`\`bash
pnpm install
npx hardhat compile
npx hardhat test
\`\`\`

## Conventions

- Solidity 0.8.34, optimizer enabled (200 runs)
- All public functions must have NatSpec comments
- All state-changing functions require a nonce parameter for replay protection
- Fees collected via \`_collectFee\` helper only - never transfer directly
- No new external dependencies without discussion

## Testing

All tests must pass before opening a PR:

\`\`\`bash
npx hardhat test
\`\`\`

Add tests for any new function or behavior change.

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the Apache License 2.0.
`,

server: `# Contributing to gitbank/server

Thanks for your interest in contributing.

## Before you start

- Open an issue first for non-trivial changes
- For bugs, include steps to reproduce and expected vs actual behavior

## Development setup

\`\`\`bash
pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
\`\`\`

## Conventions

### API changes

The API contract lives in \`api-spec/openapi.yaml\`. This is the source of truth.

1. Edit the OpenAPI spec first
2. Run codegen: \`pnpm --filter @workspace/api-spec run codegen\`
3. Implement the route in \`api-server/src/routes/\`
4. Use generated Zod schemas for input/output validation

Never edit files in \`api-zod/src/generated/\` directly.

### Database changes

The schema lives in \`db/src/schema/index.ts\`.

1. Edit the schema
2. Run: \`pnpm --filter @workspace/db run push\` (dev only)
3. For production, generate and apply a migration

### Logging

Never use \`console.log\` in server code. Use \`req.log\` in route handlers and the singleton \`logger\` for non-request contexts.

## Type checking

\`\`\`bash
pnpm run typecheck
\`\`\`

Must pass with zero errors before opening a PR.

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
`,

autogit: `# Contributing to AutoGit

Thanks for your interest in contributing.

## Before you start

- Open an issue first for non-trivial changes
- For bugs, include steps to reproduce and expected vs actual behavior

## Development setup

\`\`\`bash
pnpm install
pnpm dev
\`\`\`

## Conventions

### AI providers

Supported providers are defined in \`src/components/ProviderLogos.tsx\`. To add a new provider,
add an entry to the \`PROVIDERS\` array with its API base URL, model list, and logo component.

### Styling

- Tailwind v4 utility classes only
- Framer Motion for animations
- All new components go in \`src/components/\`

## Type checking

\`\`\`bash
pnpm run typecheck
\`\`\`

Must pass with zero errors before opening a PR.

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
`,

"autogit-hackathon": `# Contributing to autogit-hackathon

This is a hackathon. Read [HACKATHON.md](HACKATHON.md) for the full submission rules.

## Summary

- Add one \`.md\` file to the \`templates/\` folder
- Fill in the frontmatter (\`title\`, \`app_type\`, \`wallet\`)
- Open a PR
- If valid, your PR is auto-merged and 5 USDC is sent to your wallet automatically

## Rules

- One entry per GitHub account
- One PR per entry, one file per PR
- The \`app_type\` must be unique (not already in the repo)
- Your prompt must produce a working React app in AutoGit without manual edits

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
`,

"gitbank-x": `# Contributing to gitbank-x

Thanks for your interest in contributing.

## Before you start

- Open an issue first for non-trivial changes
- For bugs, include steps to reproduce and expected vs actual behavior
- For security issues, do not open a public issue - email the maintainers directly

## Development setup

\`\`\`bash
pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
\`\`\`

## Conventions

### Bot commands

New commands are handled in \`api-server/src/lib/x-bot.ts\`. Each command maps to a relayer call in \`api-server/src/lib/relayer.ts\`. Follow the existing pattern:

1. Add intent type to the Claude Haiku parser prompt
2. Add a handler branch in \`handleMention\`
3. Call the appropriate relayer function
4. Post a receipt reply with tx hash and Basescan link

### Database changes

The schema lives in \`db/src/schema/\`. Edit there, then run:

\`\`\`bash
pnpm --filter @workspace/db run push
\`\`\`

### Logging

Never use \`console.log\` in server code. Use \`req.log\` in route handlers and the singleton \`logger\` for non-request contexts.

## Type checking

\`\`\`bash
pnpm --filter @workspace/api-server run typecheck
\`\`\`

Must pass with zero errors before opening a PR.

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
`,

app: `# Contributing to gitbank/app

Thanks for your interest in contributing.

## Before you start

- Open an issue first for non-trivial changes
- For bugs, include steps to reproduce and expected vs actual behavior

## Development setup

\`\`\`bash
pnpm install
pnpm --filter @workspace/gitbank run dev
\`\`\`

## Conventions

### UI scope

The web UI is intentionally limited to onboarding and monitoring. Do not add UI for operations that should be bot commands. All vault, project, and bounty actions happen via \`@gitbankbot\` mentions in GitHub.

### API client

Do not edit files in \`api-client/src/generated/\` directly. They are generated from the OpenAPI spec in \`gitbank/server\`.

### Styling

- Tailwind v4 utility classes only - no inline styles
- Framer Motion for animations
- Follow existing component patterns in \`web/src/components/\`

## Type checking

\`\`\`bash
pnpm run typecheck
\`\`\`

Must pass with zero errors before opening a PR.

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
`,

"mcp": `# Contributing to gitbankio/mcp

## Getting started

\`\`\`bash
git clone https://github.com/gitbankio/mcp
cd mcp
pnpm install
pnpm run typecheck
\`\`\`

## Guidelines

- Read tools (get_vault_balance, get_transactions, get_project_status, list_repos, check_pending) must never write to DB or chain
- Write tools (request_*) only write to the mcp_pending_commands table and return a confirm_code - they never directly touch the chain
- No em dash in any file
- GitHub username lookup uses public GitHub API (no auth required for public users)
- Vault reads use Base mainnet RPC via viem

## License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
`,

"x402": `# Contributing to gitbankio/x402

## Getting started

\`\`\`bash
git clone https://github.com/gitbankio/x402
cd x402
npm install
npm run typecheck
\`\`\`

## Guidelines

- Keep functions focused and composable (requirements, signing, client are separate)
- No dependencies outside of viem
- No em dash in any file
- Test against a real x402 endpoint before submitting a PR

## License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
`,

  "copilot-extension": `# Contributing to gitbankio/copilot-extension

Thanks for your interest in contributing to the Gitbank GitHub Copilot Extension.

## What is this repo

This is the GitHub Copilot Extension for Gitbank. It is an Express.js agent endpoint that lets users type \`@gitbankbot\` in GitHub Copilot to interact with their Web3 vault on Base L2.

The full implementation lives in the Gitbank server monorepo. This repo documents the agent protocol and serves as the public face of the extension.

## Good contributions

- Improve the command examples or user-facing text in README
- Document new commands or confirm flow changes
- Report bugs via GitHub Issues (include the Copilot surface you used: github.com/copilot, VS Code, or GitHub Mobile)
- Add integration guides for other Copilot surfaces

## How to report a bug

1. Open an issue with the command you typed and the response you got
2. Include which Copilot surface you were using
3. Mention whether it was a read command (balance, history) or a write command (deposit, swap, etc.)

## Rules

- No em dash in any file
- No Replit or internal tooling mentions
- README changes must reflect the actual behavior of the live endpoint

## License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
`,

  "plugin": `# Contributing to gitbankio/plugin

Thank you for your interest in contributing.

## What lives here

This repo contains exactly one deliverable: \`plugin.md\`. It is the canonical Gitbank AI plugin file -- a structured markdown document that teaches any AI assistant how to interact with the Gitbank API in relayer mode (no wallet required).

## How to contribute

**Improving the plugin file**

- Open an issue describing what is missing, unclear, or incorrect
- Submit a pull request against \`plugin.md\`
- Changes must remain AI-readable: clear section headers, consistent parameter tables, working example sessions

**Adding platform-specific guidance to the README**

- If you successfully load the plugin into an AI not listed in the README, open a PR adding setup instructions for that platform
- Keep instructions concise: upload file, prompt format, any platform-specific caveats

## Rules

- English only
- No wallet connection instructions -- this plugin is relayer mode only
- No references to internal tooling
- Keep the plugin file self-contained -- it must work without any external context

## Testing your changes

After editing \`plugin.md\`, load it into at least one AI assistant and verify:

1. Balance check works: \`"Check my vault. GitHub: <testuser>"\`
2. Prepare flow works: \`"Swap 1 USDC to WETH. GitHub: <testuser>"\` -- AI should call the prepare endpoint and show the confirm instructions

## License

Apache 2.0
`,

  "base-plugin": `# Contributing to gitbankio/base-plugin

Thanks for your interest in contributing.

## What is this repo

This repo contains the Gitbank plugin for Base MCP. It has two files:

- \`gitbank-base-mcp-plugin.md\` -- full plugin spec for Base MCP sessions (GET endpoint approach)
- \`SKILL.md\` -- condensed Base MCP skill spec with frontmatter, endpoint reference, and example flows

## Good contributions

- Improve SKILL.md or gitbank-base-mcp-plugin.md (clearer endpoint descriptions, better examples)
- Correct endpoint params or response shapes if the Gitbank API changes
- Fix typos or unclear wording in README
- Report issues via GitHub Issues (include the AI client and the operation that failed)

## Workflow

1. Open an issue describing the change before opening a PR
2. Fork the repo, make changes on a branch
3. Open a PR with a clear description of what changed and why

## Rules

- No em dash in any file
- No internal tooling mentions
- Endpoint descriptions in SKILL.md must match the live behavior of \`https://gitbank.io/api/public\`
- All examples must use realistic amounts and valid token symbols (USDC, WETH)

## License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
`,

  "gitbank-rwa": `# Contributing to gitbankio/gitbank-rwa

Thanks for your interest in contributing.

## Before you start

- Open an issue first for non-trivial changes
- For bugs, include steps to reproduce and expected vs actual behavior
- For security issues, do not open a public issue

## Development setup

\`\`\`bash
pnpm install
pnpm --filter @workspace/contracts run compile
pnpm --filter @workspace/contracts run test
\`\`\`

Mock mode (no real cross-chain calls):

\`\`\`bash
CCTP_MOCK=true JUPITER_MOCK=true node your-script.js
\`\`\`

## Conventions

- Solidity 0.8.24, optimizer enabled
- All public functions must have NatSpec comments
- TypeScript strict mode, no \`any\`
- Pyth price IDs must be verified from https://pyth.network/developers/price-feed-ids
- Ondo mint addresses must be verified from Ondo docs before any mainnet use

## Testing

All tests must pass before opening a PR:

\`\`\`bash
pnpm --filter @workspace/contracts run test
\`\`\`

Add tests for any new ticker, contract function, or bridge path.

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the Apache License 2.0.
`,

  "B20": `# Contributing to gitbankio/B20

Thanks for your interest in contributing to gitbank/B20.

## What is this repo

B20-compatible soul-bound gitStock contracts for Base Beryl.
Implements the Base B20 Asset variant interface for RWA stock tokens.

## Before you start

- Open an issue first for non-trivial changes
- For security issues, do not open a public issue

## Development setup

\`\`\`bash
pnpm install
npx hardhat compile
npx hardhat test test/GitStockB20.ts
\`\`\`

## Conventions

- Solidity 0.8.34, optimizer enabled, evmVersion cancun
- All public functions must have NatSpec comments
- TypeScript strict mode, no \`any\`
- Memo encoding: \`abi.encode(string, uint256, string, uint256)\` — do not change layout

## Testing

All 12 tests must pass before opening a PR:

\`\`\`bash
npx hardhat test test/GitStockB20.ts
\`\`\`

## Pull requests

- One concern per PR
- Clear description of what changed and why
- Reference related issues with \`Closes #<number>\`

## License

By contributing, you agree that your contributions will be licensed under the Apache License 2.0.
`,

  "kimi-plugin": `# Contributing to gitbankio/kimi-plugin

Thanks for your interest in contributing to the Gitbank Kimi Code plugin.

## What is this repo

This repo is a [Kimi Code CLI](https://kimi.com/code) plugin that connects Gitbank's MCP server to your coding session.

It contains:
- \`kimi.plugin.json\` - plugin manifest (MCP server URL + skills config)
- \`skills/gitbank/SKILL.md\` - agent instructions for using Gitbank tools

## Good contributions

- Improve the SKILL.md instructions (better tool usage examples, clearer explanations)
- Add new skill files for specific workflows (e.g. bounty review, project audit)
- Fix typos or unclear wording in README or skills
- Add config examples for other MCP clients

## Workflow

1. Open an issue describing the change before opening a PR
2. Fork the repo, make changes on a branch
3. Open a PR with a clear description of what changed and why

## Rules

- No em dash in any file
- No Replit or internal tooling mentions
- SKILL.md changes must be tested in a real Kimi Code session before submitting
- Keep instructions concise; the agent reads SKILL.md on every session start

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
`,

};

// ── Root workspace files for server/app repos ─────────────────────────────────

const ROOT_PKG = {
  server: JSON.stringify({
    name: "gitbank-server",
    private: true,
    packageManager: "pnpm@10.10.0",
    scripts: {
      typecheck: "pnpm --filter @workspace/api-server run typecheck && pnpm --filter @workspace/db run typecheck && pnpm --filter @workspace/api-spec run typecheck",
      dev: "pnpm --filter @workspace/api-server run dev",
    },
  }, null, 2),

  app: JSON.stringify({
    name: "gitbank-app",
    private: true,
    packageManager: "pnpm@10.10.0",
    scripts: {
      typecheck: "pnpm --filter @workspace/gitbank run typecheck",
      dev: "pnpm --filter @workspace/gitbank run dev",
    },
  }, null, 2),

  "gitbank-x": JSON.stringify({
    name: "gitbank-x",
    private: true,
    packageManager: "pnpm@10.10.0",
    scripts: {
      typecheck: "pnpm --filter @workspace/api-server run typecheck && pnpm --filter @workspace/db run typecheck",
      dev: "pnpm --filter @workspace/api-server run dev",
    },
  }, null, 2),

  "gitbank-rwa": JSON.stringify({
    name: "gitbank-rwa",
    private: true,
    packageManager: "pnpm@10.10.0",
    scripts: {
      compile: "pnpm --filter @workspace/contracts run compile",
      test: "pnpm --filter @workspace/contracts run test",
    },
  }, null, 2),
};

const ROOT_WORKSPACE = {
  server:      `packages:\n  - api-server\n  - db\n  - api-spec\n  - api-zod\n`,
  app:         `packages:\n  - web\n  - api-client\n`,
  "gitbank-x": `packages:\n  - api-server\n  - db\n`,
  "gitbank-rwa": `packages:\n  - contracts\n  - packages/*\n`,
};

// ── Repo definitions ──────────────────────────────────────────────────────────

const REPOS = {

  contracts: {
    // Copy contracts/ content flat to repo root (not into a subdir)
    dirs: [{ src: "contracts", dest: "." }],
    commits(tmp) {
      commit("init hardhat project with typescript and base l2 network config",
        ["package.json", "tsconfig.json", "hardhat.config.ts", ".gitignore"], tmp);
      commit("add gittoken non-transferable soul-bound erc-20 with no transfer or approve",
        ["src/GitToken.sol"], tmp);
      commit("add gitvault with lock unlock swap 2-step-transfer and fee collection",
        ["src/GitVault.sol"], tmp);
      commit("add gitvaultfactory with eip-1167 minimal proxy clone pattern",
        ["src/GitVaultFactory.sol"], tmp);
      commit("add unit tests for vault lifecycle factory deployment and edge cases",
        ["test/"], tmp);
      commit("add deploy scripts with base sepolia and mainnet verified addresses",
        ["scripts/", "deployments.json"], tmp);
      commitAll("add readme apache 2.0 license and contributing guide", tmp);
    },
  },

  server: {
    dirs: [
      { src: "artifacts/api-server", dest: "api-server" },
      { src: "lib/db",               dest: "db"          },
      { src: "lib/api-spec",         dest: "api-spec"    },
      { src: "lib/api-zod",          dest: "api-zod"     },
      { src: "scripts",              dest: "scripts"     },
    ],
    commits(tmp) {
      commit("init pnpm monorepo with express api server and openapi contract",
        ["api-server/package.json", "api-server/tsconfig.json", "api-server/src/index.ts",
         "api-server/src/app.ts", "api-server/src/lib/logger.ts",
         "api-spec/", "api-zod/"], tmp);
      commit("add drizzle orm schema for users vaults installations projects tasks and transactions",
        ["db/src/schema/users.ts", "db/src/schema/installations.ts",
         "db/src/schema/projects.ts", "db/src/schema/tasks.ts",
         "db/src/schema/transactions.ts", "db/src/schema/pending-transfers.ts",
         "db/drizzle.config.ts", "db/package.json", "db/tsconfig.json",
         "db/src/index.ts"], tmp);
      commit("add db tables for x-users pending-deposits launched-tokens command-log and scaffolds",
        ["db/src/schema/x-users.ts", "db/src/schema/pending-deposits.ts",
         "db/src/schema/launched-tokens.ts", "db/src/schema/command-log.ts",
         "db/src/schema/contest-entries.ts", "db/src/schema/scaffolds.ts",
         "db/src/schema/index.ts"], tmp);
      commit("add github app oauth flow webhook hmac verification and installation management",
        ["api-server/src/lib/github-app.ts", "api-server/src/routes/auth.ts",
         "api-server/src/routes/webhook.ts", "api-server/src/routes/repos.ts"], tmp);
      commit("add aes-256-gcm key engine viem relayer and uniswap v3 swap support",
        ["api-server/src/lib/key-engine.ts", "api-server/src/lib/relayer.ts",
         "api-server/src/lib/tokens.ts"], tmp);
      commit("add github bot handler with claude haiku nlp and on-chain command execution",
        ["api-server/src/lib/"], tmp);
      commit("add x bot handler x poller deposit auto-shield and clanker token launch",
        ["api-server/src/lib/x-bot.ts", "api-server/src/lib/x-client.ts",
         "api-server/src/lib/x-data.ts", "api-server/src/lib/x-poller.ts",
         "api-server/src/lib/x-clanker.ts", "api-server/src/lib/deposit-poller.ts",
         "api-server/src/lib/tx-confirmer.ts"], tmp);
      commit("add vault tokens transactions stats contest and short-url routes",
        ["api-server/src/routes/vault.ts", "api-server/src/routes/tokens.ts",
         "api-server/src/routes/transactions.ts", "api-server/src/routes/stats.ts",
         "api-server/src/routes/contest.ts", "api-server/src/routes/tx-short.ts",
         "api-server/src/routes/vault-short.ts", "api-server/src/routes/autogit.ts",
         "api-server/src/routes/projects.ts", "api-server/src/routes/index.ts"], tmp);
      commit("add e2e scripts for gitops sepolia vault lifecycle and token backfill",
        ["scripts/"], tmp);
      commitAll("add readme contributing guide and mit license", tmp);
    },
  },

  app: {
    dirs: [
      { src: "artifacts/gitbank",        dest: "web"        },
      { src: "lib/api-client-react",     dest: "api-client" },
    ],
    commits(tmp) {
      commit("init vite 7 react 19 app with tailwind v4 wouter and framer-motion",
        ["web/package.json", "web/tsconfig.json", "web/vite.config.ts",
         "web/index.html", "web/src/main.tsx"], tmp);
      commit("add marketing site with landing vault gitlock community and roadmap pages",
        ["web/src/pages/Home.tsx", "web/src/pages/home/",
         "web/src/pages/vault.tsx", "web/src/pages/gitlock.tsx",
         "web/src/pages/community.tsx", "web/src/pages/roadmap.tsx",
         "web/src/pages/docs.tsx", "web/src/pages/fees.tsx",
         "web/src/pages/gitswap.tsx", "web/src/pages/terms.tsx",
         "web/src/pages/privacy.tsx", "web/src/components/"], tmp);
      commit("add security ecosystem and github app integration landing pages",
        ["web/src/pages/security.tsx", "web/src/pages/ecosystem.tsx",
         "web/src/pages/github-app.tsx", "web/src/pages/hackathon.tsx"], tmp);
      commit("add github oauth onboarding flow and one-time vault deploy",
        ["web/src/pages/app/Onboarding.tsx", "web/src/pages/app/onboarding/"], tmp);
      commit("add dashboard with real on-chain vault balances and transaction history",
        ["web/src/pages/app/dashboard.tsx"], tmp);
      commit("add connected repos page with github app installation management",
        ["web/src/pages/app/repos.tsx"], tmp);
      commit("add gitbank-x landing page and x bot deposit tracker",
        ["web/src/pages/gitbank-x.tsx",
         "web/src/pages/deposit-tracker.tsx"], tmp);
      commit("add project management pages with bounty assignment and detail views",
        ["web/src/pages/app/projects.tsx", "web/src/pages/app/projects-new.tsx",
         "web/src/pages/app/project-detail.tsx", "web/src/pages/app/keys.tsx",
         "web/src/pages/app/swap.tsx", "web/src/pages/app/vault-lock.tsx",
         "web/src/pages/app/vault-transfer.tsx",
         "web/src/pages/app/vault-unlock.tsx"], tmp);
      commit("add dapp sidebar 185px with live github user data and workspace nav",
        ["web/src/components/layout/DAppSidebar.tsx"], tmp);
      commit("add generated react query hooks from openapi spec",
        ["api-client/"], tmp);
      commitAll("add readme contributing guide and mit license", tmp);
    },
  },

  autogit: {
    // Copy artifacts/autogit/ flat to repo root (no "artifacts" subfolder)
    dirs: [{ src: "artifacts/autogit", dest: "." }],
    commits(tmp) {
      commit("scaffold project with vite 5, react 18, typescript, tailwind",
        ["package.json", "tsconfig.json", "vite.config.ts", "index.html",
         "src/main.tsx", "src/index.css"], tmp);
      commit("add multi-provider ai selector for openai, anthropic, gemini, groq, deepseek",
        ["src/components/ProviderLogos.tsx"], tmp);
      commit("add prompt input with streaming code generation via sse",
        ["src/pages/Landing.tsx"], tmp);
      commit("add split-pane editor with file tree, deploy modal, and push updates",
        ["src/pages/Editor.tsx"], tmp);
      commit("add project history sidebar with session navigation and status badges",
        ["src/components/ProjectSidebar.tsx"], tmp);
      commitAll("add readme, contributing guide, and mit license", tmp);
    },
  },

  "gitbank-x": {
    dirs: [
      { src: "artifacts/api-server", dest: "api-server" },
      { src: "lib/db",               dest: "db"          },
    ],
    commits(tmp) {
      commit("init express server with typescript pino logging and drizzle orm",
        ["api-server/package.json", "api-server/tsconfig.json",
         "api-server/src/index.ts", "api-server/src/app.ts",
         "api-server/src/lib/logger.ts"], tmp);
      commit("add postgres schema for x-users vaults deposits and token launches",
        ["db/"], tmp);
      commit("add aes-256-gcm execution keypair engine for per-user encrypted keys",
        ["api-server/src/lib/key-engine.ts"], tmp);
      commit("add viem relayer for meta-transaction signing on base l2",
        ["api-server/src/lib/relayer.ts", "api-server/src/lib/tokens.ts"], tmp);
      commit("add x api client with oauth1 mentions search and post tweet",
        ["api-server/src/lib/x-client.ts"], tmp);
      commit("add claude haiku nlp parser for tweet command extraction",
        ["api-server/src/lib/x-bot.ts"], tmp);
      commit("add x poller with deduplication and startup-safe mention filtering",
        ["api-server/src/lib/x-poller.ts", "api-server/src/lib/x-data.ts"], tmp);
      commit("add deposit poller with auto-shield weth rewards and x notification",
        ["api-server/src/lib/deposit-poller.ts",
         "api-server/src/lib/tx-confirmer.ts"], tmp);
      commit("add clanker token launch integration with x announcement",
        ["api-server/src/lib/x-clanker.ts"], tmp);
      commit("add api routes for vault tokens transactions stats and short urls",
        ["api-server/src/routes/"], tmp);
      commitAll("add readme env example and mit license", tmp);
    },
  },

  "autogit-hackathon": {
    dirs: [{ src: "contest", dest: "." }],
    // Fetch live participants data + generated HTML from remote so that
    // workflow-written data is never overwritten by a code push.
    async restoreRemoteFiles(tmp, token) {
      const AH = {
        Authorization: `token ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      };
      const files = ["data/participants.json", "docs/index.html"];
      for (const filePath of files) {
        try {
          const res = await fetch(
            `https://api.github.com/repos/${ORG}/autogit-hackathon/contents/${filePath}`,
            { headers: AH }
          );
          if (!res.ok) continue;
          const { content } = await res.json();
          const decoded = Buffer.from(content, "base64").toString("utf-8");
          const dest = join(tmp, filePath);
          mkdirSync(join(tmp, filePath.split("/")[0]), { recursive: true });
          writeFileSync(dest, decoded);
          console.log(`  Restored ${filePath} from remote (${decoded.length} bytes)`);
        } catch {
          // Remote file doesn't exist yet — keep local version
        }
      }
    },
    commits(tmp) {
      commit("init hackathon repo with github actions and participant list",
        [".github/"], tmp);
      commit("add example templates for landing page and portfolio",
        ["templates/"], tmp);
      commit("add participant list generated page",
        ["docs/", "scripts/generate-list.js", "data/participants.json"], tmp);
      commitAll("add hackathon rules, readme, contributing guide, and mit license", tmp);
    },
  },

  "mcp": {
    dirs: [{ src: "lib/mcp", dest: "." }],
    commits(tmp) {
      commit("init mcp server package with modelcontextprotocol sdk and viem",
        ["package.json", "tsconfig.json"], tmp);
      commit("add vault reader to resolve github id and read balances on base mainnet",
        ["src/lib/github-id.ts", "src/lib/vault-reader.ts"], tmp);
      commit("add pending command store with confirm code generation, status polling, and typed params per command",
        ["src/lib/pending.ts"], tmp);
      commit("add get_vault_balance tool for on-chain weth and usdc locked balance",
        ["src/tools/vault-balance.ts"], tmp);
      commit("add get_transactions tool for recent vault transaction history",
        ["src/tools/transactions.ts"], tmp);
      commit("add get_project_status tool for project budget and task tracking",
        ["src/tools/project-status.ts"], tmp);
      commit("add list_repos tool for github app installation lookup",
        ["src/tools/repos.ts"], tmp);
      commit("add write tools: deposit withdraw swap bounty and mcp-exclusive launch_token with 0.01 eth buy-in and gitbank holder airdrop",
        ["src/tools/write-tools.ts"], tmp);
      commit("add createMcpServer factory with five read tools and five write tools",
        ["src/index.ts"], tmp);
      commitAll("add readme contributing guide and apache-2.0 license", tmp);
    },
  },

  "x402": {
    dirs: [{ src: "lib/x402", dest: "." }],
    commits(tmp) {
      commit("init package with typescript config and apache-2.0 license",
        ["package.json", "tsconfig.json"], tmp);
      commit("add x402 v2 typescript types for payment option, payload, and response",
        ["src/types.ts"], tmp);
      commit("add fetchX402Requirements to probe url and parse payment-required header",
        ["src/requirements.ts"], tmp);
      commit("add signEip3009Authorization for eip-3009 transferwithauthorization signing",
        ["src/sign.ts"], tmp);
      commit("add sendX402Request client with payment-signature header support",
        ["src/client.ts"], tmp);
      commit("add payX402 one-call helper and barrel export",
        ["src/index.ts"], tmp);
      commitAll("add examples, readme, contributing guide, and license", tmp);
    },
  },

  "plugin": {
    dirs: [],
    setup(tmp) {
      const pluginMd = `---
title: "Gitbank Plugin"
version: "1.0.0"
description: "Manage your Web3 vault on Base via GitHub identity. No wallet required. All transactions executed by the Gitbank relayer -- Gitbank pays all gas."
api_base: "https://gitbank.io/api/public"
mcp_server: "https://gitbank.io/api/mcp"
chain: "Base Mainnet (chainId 8453)"
---

# Gitbank Plugin

Gitbank is an IssueOps platform for Web3 teams. Every GitHub account gets a **soul-bound vault on Base Mainnet**, anchored to the account's permanent GitHub user ID.

**This plugin uses relayer mode.** No wallet connection required. All transactions are signed and submitted by the Gitbank relayer. Gitbank pays all gas fees. The user only needs to confirm their identity by posting one comment on GitHub.

**Supported tokens:** USDC (\`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913\`), WETH (\`0x4200000000000000000000000000000000000006\`)

**Chain:** Base Mainnet (\`8453\`)

**API base URL:** \`https://gitbank.io/api/public\`

---

## How It Works

\`\`\`
User: "Swap 50 USDC to WETH, my GitHub is alice"

1. AI calls GET /vault/by-github/alice
   -> vault_address, USDC: 250.00, WETH: 0.00

2. AI calls GET /prepare/swap?username=alice&amount=50&from_token=USDC&to_token=WETH&mode=relayer
   -> { confirm_code: "mcp1a2b3c4d", confirm_url: "...", instructions: "..." }

3. AI shows the user the instructions field verbatim:
   "Swap 50 USDC to WETH queued.
    To authorize, open: https://github.com/gitbankio/playground/discussions/4
    Post this comment: @gitbankbot confirm mcp1a2b3c4d
    (Expires in 10 minutes. Only @alice can confirm.)"

4. User opens the GitHub link and posts the comment as @alice.

5. Gitbank bot verifies @alice posted (via HMAC-signed webhook).
   Identity check: if commenter is NOT @alice, bot rejects.

6. Bot executes the swap via relayer. Gitbank pays gas.
   Bot posts in the GitHub thread:
   "Swap confirmed. Tx: https://basescan.org/tx/0x..."

7. Done. No wallet. No gas.
\`\`\`

**Identity guarantee:** GitHub webhook payloads are HMAC-signed by GitHub. The bot reads sender identity from the signed payload only. It cannot be spoofed.

---

## Read Endpoints

### \`GET /api/public/vault/by-github/:github_username\`

Returns vault address and current USDC + WETH balances. **Always call this first.**

\`\`\`
GET https://gitbank.io/api/public/vault/by-github/alice
\`\`\`

Response (vault deployed):
\`\`\`json
{
  "github_username": "alice",
  "vault_address": "0x...",
  "vault_deployed": true,
  "balances": {
    "USDC": "250.00",
    "WETH": "0.050000"
  },
  "chain": "base",
  "chain_id": 8453
}
\`\`\`

Response (vault not deployed):
\`\`\`json
{
  "github_username": "alice",
  "vault_deployed": false,
  "balances": {}
}
\`\`\`

If \`vault_deployed\` is \`false\`, proceed normally. Vault auto-deploys on first prepare request -- free, Gitbank pays deployment gas.

### \`GET /api/public/vault/:vault_address\`

Returns balances for a known vault address.

### \`GET /api/public/transactions/:github_username\`

Returns the 20 most recent vault transactions.

\`\`\`
GET https://gitbank.io/api/public/transactions/alice
\`\`\`

---

## Prepare Endpoints (Relayer Mode)

All prepare endpoints queue a pending vault operation and return a confirm code. The operation executes only after the correct GitHub account confirms it. **Always use \`mode=relayer\`.**

**All prepare endpoints return the same shape:**
\`\`\`json
{
  "ok": true,
  "command": "swap",
  "username": "alice",
  "confirm_code": "mcp1a2b3c4d",
  "instructions": "Swap 50 USDC to WETH in @alice's vault queued.\\n\\nTo authorize, open:\\nhttps://github.com/gitbankio/playground/discussions/4\\n\\nPost this comment:\\n@gitbankbot confirm mcp1a2b3c4d\\n\\n(Expires in 10 minutes. Only @alice can confirm it.)",
  "confirm_url": "https://github.com/gitbankio/playground/discussions/4",
  "expires_in_seconds": 600
}
\`\`\`

**Always show the \`instructions\` field verbatim to the user.**

---

### \`GET /api/public/prepare/deposit\`

\`\`\`
GET https://gitbank.io/api/public/prepare/deposit?username=alice&amount=50&token=USDC&mode=relayer
\`\`\`

| Param | Required | Description |
|-------|----------|-------------|
| \`username\` | yes | GitHub username |
| \`amount\` | yes | Human-decimal amount (e.g. \`50\` for 50 USDC, \`0.001\` for 0.001 WETH) |
| \`token\` | yes | \`USDC\` or \`WETH\` |
| \`mode\` | yes | Always \`relayer\` |

---

### \`GET /api/public/prepare/withdraw\`

\`\`\`
GET https://gitbank.io/api/public/prepare/withdraw?username=alice&amount=50&token=USDC&to=0x1234...&mode=relayer
\`\`\`

| Param | Required | Description |
|-------|----------|-------------|
| \`username\` | yes | GitHub username |
| \`amount\` | yes | Human-decimal amount |
| \`token\` | yes | \`USDC\` or \`WETH\` |
| \`to\` | yes | Destination wallet address (EVM) |
| \`mode\` | yes | Always \`relayer\` |

A 0.1% protocol fee applies.

---

### \`GET /api/public/prepare/swap\`

\`\`\`
GET https://gitbank.io/api/public/prepare/swap?username=alice&amount=50&from_token=USDC&to_token=WETH&mode=relayer
\`\`\`

| Param | Required | Description |
|-------|----------|-------------|
| \`username\` | yes | GitHub username |
| \`amount\` | yes | Human-decimal amount of \`from_token\` |
| \`from_token\` | yes | \`USDC\` or \`WETH\` |
| \`to_token\` | yes | \`USDC\` or \`WETH\` (must differ) |
| \`mode\` | yes | Always \`relayer\` |

A 0.3% protocol fee applies.

---

### \`GET /api/public/prepare/transfer\`

Send USDC or WETH from one Gitbank vault to another (GitHub-to-GitHub transfer).

\`\`\`
GET https://gitbank.io/api/public/prepare/transfer?username=alice&to_username=bob&amount=50&token=USDC&mode=relayer
\`\`\`

| Param | Required | Description |
|-------|----------|-------------|
| \`username\` | yes | Sender GitHub username |
| \`to_username\` | yes | Recipient GitHub username |
| \`amount\` | yes | Human-decimal amount |
| \`token\` | yes | \`USDC\` or \`WETH\` |
| \`mode\` | yes | Always \`relayer\` |

Uses 2-step commit-reveal to prevent front-running. Relayer handles both steps.

---

## Operation Summary

| Operation | Endpoint | Gas paid by | Wallet needed |
|-----------|----------|-------------|---------------|
| Check balance | \`GET /vault/by-github/:username\` | n/a | No |
| Deposit USDC/WETH | \`GET /prepare/deposit?...&mode=relayer\` | Gitbank relayer | No |
| Withdraw USDC/WETH | \`GET /prepare/withdraw?...&mode=relayer\` | Gitbank relayer | No |
| Swap USDC <-> WETH | \`GET /prepare/swap?...&mode=relayer\` | Gitbank relayer | No |
| Transfer to another user | \`GET /prepare/transfer?...&mode=relayer\` | Gitbank relayer | No |
| View transactions | \`GET /transactions/:username\` | n/a | No |

---

## Orchestration Pattern

\`\`\`
1. GET /vault/by-github/:username
   -> note vault_address and balances

2. GET /prepare/<operation>?username=<username>&...&mode=relayer
   -> confirm_code, instructions, confirm_url

3. Show the user the instructions field verbatim.
   Remind them: only their GitHub account can confirm this.

4. User opens confirm_url and posts the comment on GitHub.

5. Gitbank bot verifies identity. If commenter is wrong GitHub user, bot rejects.

6. Bot executes via relayer, posts Basescan tx link in the GitHub thread.

7. Tell the user: "Transaction confirmed. Check the GitHub thread for the Basescan link."
\`\`\`

---

## Example Sessions

**Check vault balance**

\`\`\`
What's in my Gitbank vault? GitHub: alice
\`\`\`

1. \`GET /vault/by-github/alice\` -> show USDC and WETH balances.

---

**Deposit 100 USDC**

\`\`\`
Deposit 100 USDC into my Gitbank vault. GitHub: alice.
\`\`\`

1. \`GET /vault/by-github/alice\` -> vault_address.
2. \`GET /prepare/deposit?username=alice&amount=100&token=USDC&mode=relayer\` -> instructions.
3. Show instructions. User confirms on GitHub. Relayer executes. Bot posts Basescan link.

---

**Swap 50 USDC to WETH**

\`\`\`
Swap 50 USDC to WETH. GitHub: alice.
\`\`\`

1. \`GET /vault/by-github/alice\` -> confirm USDC balance >= 50.
2. \`GET /prepare/swap?username=alice&amount=50&from_token=USDC&to_token=WETH&mode=relayer\`.
3. Show instructions. User confirms on GitHub. Relayer executes Uniswap v3 swap.

---

**Withdraw 50 USDC to wallet**

\`\`\`
Withdraw 50 USDC from my vault to 0x1234... GitHub: alice.
\`\`\`

1. \`GET /vault/by-github/alice\` -> confirm USDC balance >= 50.
2. \`GET /prepare/withdraw?username=alice&amount=50&token=USDC&to=0x1234...&mode=relayer\`.
3. Show instructions. User confirms. Relayer executes. Done.

---

**Send 10 USDC to another user**

\`\`\`
Send 10 USDC from my vault to @bob. GitHub: alice.
\`\`\`

1. \`GET /vault/by-github/alice\` -> confirm USDC >= 10.
2. \`GET /vault/by-github/bob\` -> confirm bob has a vault.
3. \`GET /prepare/transfer?username=alice&to_username=bob&amount=10&token=USDC&mode=relayer\`.
4. Alice confirms on GitHub. Relayer executes 2-step transfer. Bob receives 10 USDC.

---

## Security Model

- **GitHub identity is mandatory.** Confirm code is bound to a specific GitHub username. Only that account can authorize the operation.
- **No execution before identity check.** Prepare endpoint returns only a confirm code. Nothing is signed or executed until the bot verifies via HMAC-signed GitHub webhook.
- **Relayer is the signer.** Gitbank relayer holds the execution keypair server-side (AES-256-GCM encrypted). User never holds a private key.
- **Destination locked at prepare time.** For withdrawals and transfers, destination is embedded in the prepared transaction and cannot be changed after the confirm code is generated.
- **Soul-bound vaults.** gitTokens are non-transferable ERC-20. Cannot be phished or drained via wallet approvals.

---

## Error Handling

| HTTP | \`error\` field | Action |
|------|--------------|--------|
| 400 | \`"username and amount are required"\` | Re-prompt user for missing info |
| 400 | \`"Invalid destination address"\` | Ask for a valid EVM address |
| 400 | \`"Unsupported token. Use USDC or WETH"\` | Clarify token symbol |
| 400 | \`"Insufficient balance"\` | Show current balance, ask for lower amount |
| 404 | \`"User not found"\` | User needs to sign up at gitbank.io first |
| 429 | \`"Rate limit exceeded"\` | Wait 1 hour, inform user |

---

## Notes

- GitHub username lookup is case-insensitive.
- Vaults auto-deploy on first prepare request. No prior setup required.
- Confirm codes expire in 10 minutes. If expired, call prepare again for a fresh code.
- GitVaultFactory on Base Mainnet: \`0xAA0a4ff46733EBaE8E658642A1314f18980fc77B\`
- For MCP-capable clients (Claude Desktop, Cursor, Windsurf), use \`https://gitbank.io/api/mcp\` for richer tool support.
`;
      writeFileSync(join(tmp, "plugin.md"), pluginMd);

      const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Download plugin.md - Gitbank</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #0d1117; color: #e6edf3; }
    .box { text-align: center; padding: 2rem; }
    .logo { font-size: 1.5rem; font-weight: 700; margin-bottom: 1rem; }
    p { color: #8b949e; margin: 0.5rem 0; }
    a { color: #58a6ff; }
  </style>
</head>
<body>
  <div class="box">
    <div class="logo">Gitbank</div>
    <p>Downloading <strong>plugin.md</strong>...</p>
    <p>If it does not start, <a id="fallback" href="plugin.md">click here</a>.</p>
  </div>
  <script>
    (async () => {
      try {
        const res = await fetch("https://raw.githubusercontent.com/gitbankio/plugin/main/plugin.md");
        const text = await res.text();
        const blob = new Blob([text], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "plugin.md";
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
      } catch (e) {
        document.getElementById("fallback").click();
      }
    })();
  </script>
</body>
</html>
`;
      writeFileSync(join(tmp, "index.html"), indexHtml);
    },
    commits(tmp) {
      commit("add gitbank ai plugin: relayer mode, no wallet required, works with any ai assistant",
        ["plugin.md"], tmp);
      commit("add github pages auto-download page", ["index.html"], tmp);
      commitAll("add readme contributing guide and apache-2.0 license", tmp);
    },
  },

  "base-plugin": {
    dirs: [{ src: "base-plugin", dest: "." }],
    localSync() {
      const root = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
      const src  = join(root, "base-plugin/gitbank-base-mcp-plugin.md");
      const dest = join(root, "artifacts/gitbank/public/gitbank-base-mcp-plugin.md");
      cpSync(src, dest);
      console.log("  Synced: base-plugin/gitbank-base-mcp-plugin.md -> artifacts/gitbank/public/gitbank-base-mcp-plugin.md");
    },
    commits(tmp) {
      commit("add gitbank skill spec with get endpoint reference and github confirm orchestration pattern",
        ["SKILL.md"], tmp);
      commit("add full plugin spec with prepare endpoints and github confirm authorization guide",
        ["gitbank-base-mcp-plugin.md"], tmp);
      commitAll("add readme contributing guide and apache-2.0 license", tmp);
    },
  },

  "kimi-plugin": {
    dirs: [{ src: "kimi-plugin", dest: "." }],
    commits(tmp) {
      commit("add kimi code cli plugin manifest with gitbank mcp server",
        ["kimi.plugin.json"], tmp);
      commit("add gitbank agent skill with tool usage guide and issueops command reference",
        ["skills/"], tmp);
      commitAll("add readme, contributing guide, and mit license", tmp);
    },
  },

  "copilot-extension": {
    dirs: [],
    commits(tmp) {
      commitAll("add readme, contributing guide, and apache-2.0 license", tmp);
    },
  },

  "gitbank-rwa": {
    dirs: [
      { src: "lib/rwa",            dest: "packages/rwa"            },
      { src: "lib/solana-relayer", dest: "packages/solana-relayer" },
      { src: "lib/jupiter",        dest: "packages/jupiter"        },
      { src: "lib/cctp",           dest: "packages/cctp"           },
    ],
    setup(tmp, root) {
      // Selectively copy only the RWA contracts (not the full vault system)
      const contractSrc = join(root, "contracts");
      mkdirSync(join(tmp, "contracts/src"),     { recursive: true });
      mkdirSync(join(tmp, "contracts/test"),    { recursive: true });
      mkdirSync(join(tmp, "contracts/scripts"), { recursive: true });
      cpSync(join(contractSrc, "src/GitStockToken.sol"),   join(tmp, "contracts/src/GitStockToken.sol"));
      cpSync(join(contractSrc, "src/GitStockFactory.sol"), join(tmp, "contracts/src/GitStockFactory.sol"));
      cpSync(join(contractSrc, "test/GitStock.ts"),        join(tmp, "contracts/test/GitStock.ts"));
      cpSync(join(contractSrc, "hardhat.config.ts"),       join(tmp, "contracts/hardhat.config.ts"));
      cpSync(join(contractSrc, "package.json"),            join(tmp, "contracts/package.json"));
      cpSync(join(contractSrc, "tsconfig.json"),           join(tmp, "contracts/tsconfig.json"));
      // Write a root tsconfig.json referencing the contracts subpackage
      writeFileSync(join(tmp, "tsconfig.json"), JSON.stringify({
        extends: "./contracts/tsconfig.json",
        compilerOptions: { composite: false },
      }, null, 2));
    },
    commits(tmp) {
      commit("add gitstocktoken soul-bound erc-20 and gitstockfactory per-ticker deployer",
        ["contracts/src/GitStockToken.sol", "contracts/src/GitStockFactory.sol"], tmp);
      commit("add hardhat test suite: factory deploy, mint, burn, soul-bound transfer reverts",
        ["contracts/test/GitStock.ts", "contracts/hardhat.config.ts",
         "contracts/package.json", "contracts/tsconfig.json"], tmp);
      commit("add rwa package: 548 ondo asset registry entries with on-chain mint addresses and pyth price feeds",
        ["packages/rwa/"], tmp);
      commit("add solana-relayer package: aes-256-gcm encrypted keypair management with sol funding",
        ["packages/solana-relayer/"], tmp);
      commit("add jupiter package: jupiter v6 rfq with market hours check and marketclosederror",
        ["packages/jupiter/"], tmp);
      commit("add cctp package: full cctp v2 implementation base to solana and solana to base with usdc ata fix",
        ["packages/cctp/"], tmp);
      commitAll("add readme contributing guide and apache-2.0 license", tmp);
    },
  },

  "B20": {
    // Standalone Hardhat repo for B20-compatible gitStock contracts
    setup(tmp, root) {
      const contractSrc = join(root, "contracts");
      const scriptsSrc  = join(root, "scripts");

      // src/b20/ contracts
      mkdirSync(join(tmp, "src/b20"), { recursive: true });
      cpSync(join(contractSrc, "src/b20/IB20Asset.sol"),          join(tmp, "src/b20/IB20Asset.sol"));
      cpSync(join(contractSrc, "src/b20/GitStockTokenB20.sol"),   join(tmp, "src/b20/GitStockTokenB20.sol"));
      cpSync(join(contractSrc, "src/b20/GitStockFactoryB20.sol"), join(tmp, "src/b20/GitStockFactoryB20.sol"));

      // test/
      mkdirSync(join(tmp, "test"), { recursive: true });
      cpSync(join(contractSrc, "test/GitStockB20.ts"), join(tmp, "test/GitStockB20.ts"));

      // scripts/
      mkdirSync(join(tmp, "scripts"), { recursive: true });
      cpSync(join(scriptsSrc, "beryl-deploy.cjs"), join(tmp, "scripts/beryl-deploy.cjs"));
      cpSync(join(scriptsSrc, "beryl-e2e.cjs"),    join(tmp, "scripts/beryl-e2e.cjs"));

      // deployments file (if it exists)
      const deploymentsPath = join(contractSrc, "deployments-beryl.json");
      if (existsSync(deploymentsPath)) {
        cpSync(deploymentsPath, join(tmp, "deployments-beryl.json"));
      }

      // Root Hardhat project files from contracts/
      cpSync(join(contractSrc, "hardhat.config.ts"), join(tmp, "hardhat.config.ts"));
      cpSync(join(contractSrc, "package.json"),      join(tmp, "package.json"));
      cpSync(join(contractSrc, "tsconfig.json"),     join(tmp, "tsconfig.json"));
    },
    commits(tmp) {
      commit("init hardhat project with typescript and base l2 beryl-sepolia network config",
        ["package.json", "tsconfig.json", "hardhat.config.ts"], tmp);
      commit("add ib20asset interface: base beryl b20 asset variant spec",
        ["src/b20/IB20Asset.sol"], tmp);
      commit("add gitstocktokenb20: soul-bound b20-compatible erc-20 with roles memos and burnblocked",
        ["src/b20/GitStockTokenB20.sol"], tmp);
      commit("add gitstockfactoryb20: per-ticker factory with mintwithmemo and burnwithmemo",
        ["src/b20/GitStockFactoryB20.sol"], tmp);
      commit("add 12-test suite: deploy mint burn soul-bound access-control burnblocked pause",
        ["test/GitStockB20.ts"], tmp);
      commit("add beryl-deploy script for beryl sepolia and base mainnet",
        ["scripts/beryl-deploy.cjs"], tmp);
      commit("add beryl-e2e script for api and on-chain integration tests",
        ["scripts/beryl-e2e.cjs"], tmp);
      commitAll("add readme contributing guide and apache-2.0 license", tmp);
    },
  },

};

// ── Ensure repo exists (creates if missing) ───────────────────────────────────

async function ensureRepo(token, org, repoName) {
  const checkRes = await fetch(`https://api.github.com/repos/${org}/${repoName}`, {
    headers: { Authorization: `token ${token}`, Accept: "application/vnd.github+json" },
  });
  if (checkRes.status === 200) {
    console.log(`  Repo ${org}/${repoName} already exists.`);
    return;
  }
  console.log(`  Creating repo ${org}/${repoName}...`);
  const createRes = await fetch(`https://api.github.com/orgs/${org}/repos`, {
    method: "POST",
    headers: {
      Authorization: `token ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: repoName,
      private: false,
      description: "Soul-bound tokenized stock layer for Gitbank. Base L2 contracts and cross-chain integration libraries for Ondo Finance RWA assets.",
      has_issues: true,
      has_projects: false,
      has_wiki: false,
    }),
  });
  if (!createRes.ok) {
    const body = await createRes.text();
    throw new Error(`Failed to create repo ${repoName}: ${body}`);
  }
  console.log(`  Created: https://github.com/${org}/${repoName}`);
  // Brief pause so GitHub has time to fully initialize the repo
  await new Promise((r) => setTimeout(r, 2000));
}

// ── Core push function ────────────────────────────────────────────────────────

async function pushRepo(token, repoName, def) {
  console.log(`\n${"─".repeat(60)}`);
  console.log(`Pushing  ${ORG}/${repoName}`);
  console.log("─".repeat(60));

  await ensureRepo(token, ORG, repoName);

  const tmp  = join(tmpdir(), `gitbank-${repoName}-${Date.now()}`);
  const root = new URL("..", import.meta.url).pathname.replace(/\/$/, "");

  mkdirSync(tmp, { recursive: true });

  try {
    run("git init -b main", tmp);
    run(`git config user.name "${GIT_AUTHOR_NAME}"`, tmp);
    run(`git config user.email "${GIT_AUTHOR_EMAIL}"`, tmp);

    // Copy source directories (with remapping)
    for (const { src, dest } of (def.dirs ?? [])) {
      const srcPath  = join(root, src);
      const destPath = dest === "." ? tmp : join(tmp, dest);
      copyDir(srcPath, destPath);
    }

    // Write generated root files
    if (ROOT_PKG[repoName]) {
      writeFileSync(join(tmp, "package.json"), ROOT_PKG[repoName]);
      writeFileSync(join(tmp, "pnpm-workspace.yaml"), ROOT_WORKSPACE[repoName]);
    }

    // Write per-repo docs
    const licenseText = (repoName === "contracts" || repoName === "x402" || repoName === "mcp" || repoName === "copilot-extension" || repoName === "base-plugin" || repoName === "gitbank-rwa" || repoName === "plugin" || repoName === "B20") ? APACHE_LICENSE : MIT_LICENSE;
    writeFileSync(join(tmp, "README.md"),      README[repoName]);
    writeFileSync(join(tmp, "CONTRIBUTING.md"), CONTRIBUTING[repoName]);
    writeFileSync(join(tmp, "LICENSE"),         licenseText);

    // Post-process: strip // @replit comments
    stripReplitComments(tmp);

    // Post-process: replace REPLIT_DOMAINS with ALLOWED_DOMAINS
    replaceInFiles(tmp, /REPLIT_DOMAINS/g, "ALLOWED_DOMAINS");

    // Optional: setup hook for selective file copies (runs after dir copy + doc write)
    if (def.setup) def.setup(tmp, root);

    // Optional: restore live files from remote before committing (e.g. participants data)
    if (def.restoreRemoteFiles) {
      await def.restoreRemoteFiles(tmp, token);
    }

    // Staged commits
    def.commits(tmp);

    // Push
    const remote = `https://x-access-token:${token}@github.com/${ORG}/${repoName}.git`;
    run(`git remote add origin ${remote}`, tmp);
    run("git push -u origin main --force", tmp);

    console.log(`\n  Done: https://github.com/${ORG}/${repoName}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

const jwt   = makeJwt(APP_ID, PEM);
const token = await getInstallationToken(jwt, ORG);

const targets = TARGET === "all" ? Object.keys(REPOS) : [TARGET];

for (const t of targets) {
  if (!REPOS[t]) { console.error(`Unknown target: ${t}`); process.exit(1); }
  await pushRepo(token, t, REPOS[t]);
  if (REPOS[t].localSync) REPOS[t].localSync();
}

console.log("\nAll repos pushed successfully.");
