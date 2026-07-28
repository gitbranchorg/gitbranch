# Track D — PR ke MoonshotAI/kimi-code (Marketplace)

## Step 1: Fork & clone

1. Buka https://github.com/MoonshotAI/kimi-code
2. Klik **Fork** (ke akun GitHub kamu sendiri, bukan gitbankio)
3. Clone fork:
   ```
   git clone https://github.com/<your-username>/kimi-code.git
   cd kimi-code
   git checkout -b feat/add-gitbank-plugin
   ```

---

## Step 2: Edit `plugins/marketplace.json`

Buka `plugins/marketplace.json`, tambah entry di akhir array `plugins`:

```json
{
  "id": "gitbank",
  "displayName": "Gitbank",
  "version": "1.0.0",
  "description": "Web3 vault and project budget tools for GitHub-native teams. Read on-chain balances, transaction history, and bounty budgets on Base L2 — without leaving your coding session.",
  "homepage": "https://github.com/gitbankio/kimi-plugin",
  "keywords": [
    "web3",
    "github",
    "vault",
    "mcp",
    "base",
    "crypto",
    "bounty",
    "issueops"
  ],
  "source": "https://github.com/gitbankio/kimi-plugin"
}
```

Full file setelah edit:

```json
{
  "version": "1",
  "plugins": [
    {
      "id": "kimi-datasource",
      "tier": "official",
      "displayName": "Kimi Datasource",
      "version": "3.1.1",
      "description": "Official datasource workflows.",
      "keywords": [
        "data",
        "mcp"
      ],
      "source": "./official/kimi-datasource"
    },
    {
      "id": "superpowers",
      "tier": "curated",
      "displayName": "Superpowers",
      "version": "5.1.0",
      "description": "Planning, TDD, debugging, and delivery workflows for coding agents.",
      "homepage": "https://github.com/obra/superpowers",
      "keywords": [
        "skills",
        "planning",
        "tdd",
        "debugging",
        "code-review"
      ],
      "source": "./curated/superpowers"
    },
    {
      "id": "gitbank",
      "displayName": "Gitbank",
      "version": "1.0.0",
      "description": "Web3 vault and project budget tools for GitHub-native teams. Read on-chain balances, transaction history, and bounty budgets on Base L2 — without leaving your coding session.",
      "homepage": "https://github.com/gitbankio/kimi-plugin",
      "keywords": [
        "web3",
        "github",
        "vault",
        "mcp",
        "base",
        "crypto",
        "bounty",
        "issueops"
      ],
      "source": "https://github.com/gitbankio/kimi-plugin"
    }
  ]
}
```

---

## Step 3: Commit & push

```bash
git add plugins/marketplace.json
git commit -m "feat(marketplace): add gitbank web3 vault plugin"
git push origin feat/add-gitbank-plugin
```

---

## Step 4: Open PR

Judul PR:
```
feat(marketplace): add Gitbank — Web3 vault tools for GitHub-native teams
```

Body PR (copy-paste ini):

---

**What is this?**

Adds [Gitbank](https://github.com/gitbankio/kimi-plugin) to the plugin marketplace. Gitbank is a GitHub-native IssueOps platform for Web3 teams — all vault operations happen via `@gitbankbot` mentions in Issues and PRs. This plugin connects Kimi Code to the Gitbank MCP server so the agent can check vault state and project budgets without leaving the session.

**What the plugin does**

Connects to `https://gitbank.io/api/mcp` via StreamableHTTP MCP transport (stateless, no auth required for read tools).

4 read-only tools:

| Tool | Description |
|---|---|
| `get_vault_balance` | WETH and USDC locked in a user's vault on Base mainnet |
| `get_transactions` | Recent deposits, withdrawals, swaps, bounty payouts |
| `get_project_status` | Project budget, spent, remaining, per-task bounty status |
| `list_repos` | GitHub repos with the Gitbank bot installed |

**Plugin manifest**: https://github.com/gitbankio/kimi-plugin/blob/main/kimi.plugin.json
**MCP package**: https://github.com/gitbankio/mcp
**Live endpoint**: https://gitbank.io/api/mcp

**Tested with**
- Kimi Code CLI `/plugins install https://github.com/gitbankio/kimi-plugin`
- MCP endpoint verified: `curl -X POST https://gitbank.io/api/mcp` returns valid MCP response

**Checklist**
- [x] `kimi.plugin.json` present in repo root
- [x] MCP server uses StreamableHTTP (stateless, compatible with MCP 2025-03-26)
- [x] All tools are read-only — no write access to chain or database
- [x] No secrets required to install or use read tools
- [x] `skills/gitbank/SKILL.md` included with usage guide

---

## Step 5: Request curated badge (separate issue)

Setelah PR di-merge, buka issue baru di MoonshotAI/kimi-code:

**Judul**: `[Marketplace] Request curated badge for gitbank plugin`

**Body**:
```
The `gitbank` plugin was recently added to the marketplace (#<pr-number>).

Requesting upgrade to `curated` tier.

Why curated:
- Live production MCP endpoint (https://gitbank.io/api/mcp) backed by deployed smart contracts on Base mainnet
- MCP package open-sourced at https://github.com/gitbankio/mcp (Apache-2.0)
- Plugin repo at https://github.com/gitbankio/kimi-plugin (MIT)
- 4 tools, all read-only, no credentials required
- SKILL.md included so the agent understands context without manual prompting
- Active project with mainnet deployment since May 2026

Happy to provide any additional verification needed.
```
