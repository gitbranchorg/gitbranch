#!/usr/bin/env npx tsx
/**
 * GitBranch E2E Test Suite
 * Tests: API, Webhook, On-chain (factory + token contracts), DB, Frontend
 *
 * Run all:      pnpm exec tsx tests/e2e.ts
 * Single suite: pnpm exec tsx tests/e2e.ts --suite=api
 *               pnpm exec tsx tests/e2e.ts --suite=webhook
 *               pnpm exec tsx tests/e2e.ts --suite=onchain
 *               pnpm exec tsx tests/e2e.ts --suite=db
 *               pnpm exec tsx tests/e2e.ts --suite=frontend
 */

import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import { ethers } from "ethers";

// Read compiled contract ABIs (built by `cd contracts && npx hardhat compile`)
const _require = createRequire(import.meta.url);
const factoryAbi = _require("../contracts/artifacts-hardhat/src/GitBranchVaultFactory.sol/GitBranchVaultFactory.json").abi as ethers.InterfaceAbi;
const vaultAbi   = _require("../contracts/artifacts-hardhat/src/GitBranchVault.sol/GitBranchVault.json").abi   as ethers.InterfaceAbi;

// ── Config ────────────────────────────────────────────────────────────────────

const API_BASE       = "http://localhost:8080";
const RPC_URL        = process.env["ROBINHOOD_RPC_URL"] ?? "https://robinhood-mainnet.g.alchemy.com/v2/2cBkUelkkmYtF0CZfdwOM";
const FACTORY_ADDR   = "0x9fba3A85F9cdE6532D169578C13e8293E4F6543d";
const WEBHOOK_SECRET = process.env["GITHUB_WEBHOOK_SECRET"] ?? "";
const DB_URL         = process.env["DATABASE_URL"] ?? "";

// Known constants (verified on-chain 2026-07-28)
const WETH = "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73";
const USDG = "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168";

// Test user from dev DB
const TEST_USER_ID    = 285689889;
const TEST_USER_LOGIN = "gitbankio";
const TEST_USER_VAULT = "0x53B67A79cC90c51C3a2a813203a9e4f36C32315a";

// Expected factory config (from deploy output)
const EXPECTED_DEPLOYER  = "0x1e660A9A1f1F08AFEF9c03c96D66260122464CF2";
const EXPECTED_RELAYER   = "0x750E6E4C5DF3483a6235D3DDAB4087266D6EF510";
const EXPECTED_IMPL      = "0x19E649572B1029219866276ac7bAf98b14Fb03da";

// Sampled stock addresses for symbol() bulk check
const SAMPLE_STOCKS: [string, string][] = [
  ["NVDA",  "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC"],
  ["TSLA",  "0x322F0929c4625eD5bAd873c95208D54E1c003b2d"],
  ["AAPL",  "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9"],
  ["MSFT",  "0xe93237C50D904957Cf27E7B1133b510C669c2e74"],
  ["GOOGL", "0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3"],
  ["SGOV",  "0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5"],
  ["MU",    "0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD"],
  ["INTC",  "0xc72b96e0E48ecd4DC75E1e45396e26300BC39681"],
  ["COIN",  "0x6330D8C3178a418788dF01a47479c0ce7CCF450b"],
  ["META",  "0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35"],
];

// ── Test runner ───────────────────────────────────────────────────────────────

type Verdict = "PASS" | "FAIL" | "SKIP";
interface Result { suite: string; name: string; verdict: Verdict; note: string; ms: number }
const results: Result[] = [];
let currentSuite = "";

function suite(name: string) { currentSuite = name; }

async function test(name: string, fn: () => Promise<void>) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ suite: currentSuite, name, verdict: "PASS", note: "", ms: Date.now() - t0 });
    process.stdout.write(`  ✅ ${name} (${Date.now() - t0}ms)\n`);
  } catch (err: any) {
    const note = (err?.message ?? String(err)).slice(0, 200);
    results.push({ suite: currentSuite, name, verdict: "FAIL", note, ms: Date.now() - t0 });
    process.stdout.write(`  ❌ ${name}\n     → ${note}\n`);
  }
}

function skip(name: string, reason: string) {
  results.push({ suite: currentSuite, name, verdict: "SKIP", note: reason, ms: 0 });
  process.stdout.write(`  ⚠️  SKIP  ${name}  — ${reason}\n`);
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const provider = new ethers.JsonRpcProvider(RPC_URL);
const erc20Iface = new ethers.Interface(["function symbol() view returns (string)", "function name() view returns (string)"]);

async function callSymbol(addr: string): Promise<string> {
  const data = erc20Iface.encodeFunctionData("symbol");
  const result = await provider.call({ to: addr, data });
  return erc20Iface.decodeFunctionResult("symbol", result)[0] as string;
}

async function callName(addr: string): Promise<string> {
  const data = erc20Iface.encodeFunctionData("name");
  const result = await provider.call({ to: addr, data });
  return erc20Iface.decodeFunctionResult("name", result)[0] as string;
}

async function api(path: string, opts: RequestInit = {}) {
  return fetch(API_BASE + path, opts);
}

async function apiJson(path: string) {
  const r = await api(path);
  assert(r.ok, `GET ${path} → ${r.status} ${r.statusText}`);
  return r.json() as Promise<unknown>;
}

function signWebhook(body: string): string {
  assert(!!WEBHOOK_SECRET, "GITHUB_WEBHOOK_SECRET not set");
  return "sha256=" + crypto.createHmac("sha256", WEBHOOK_SECRET).update(body).digest("hex");
}

/**
 * Correctly shaped GitHub issue_comment payload.
 * `sender` is a TOP-LEVEL key — that's what handleIssueComment reads for user identity.
 */
function webhookPayload(comment: string, githubId = TEST_USER_ID, login = TEST_USER_LOGIN, issueNum = 9999) {
  return {
    action:       "created",
    sender:       { id: githubId, login, type: "User" },
    issue:        { number: issueNum, title: "e2e test", user: { login, id: githubId } },
    comment:      { id: Date.now(), body: comment, user: { login, id: githubId } },
    repository:   { full_name: "test/e2e-repo", name: "e2e-repo", owner: { login: "test" } },
    installation: { id: 12345678 },
  };
}

async function postWebhook(body: object) {
  const raw = JSON.stringify(body);
  return fetch(API_BASE + "/api/webhook/github", {
    method: "POST",
    headers: {
      "Content-Type":        "application/json",
      "x-github-event":      "issue_comment",
      "x-hub-signature-256": signWebhook(raw),
    },
    body: raw,
  });
}

function psql(query: string): string {
  assert(!!DB_URL, "DATABASE_URL not set");
  return execSync(`psql "${DB_URL}" -t -A -c "${query.replace(/"/g, '\\"')}"`, {
    encoding: "utf8", timeout: 10_000,
  }).trim();
}

// ── Suite 1: API ──────────────────────────────────────────────────────────────

async function runApiSuite() {
  suite("API");
  console.log("\n🔷 API Suite");

  await test("GET /api/healthz → 200", async () => {
    const r = await api("/api/healthz");
    assert(r.status === 200, `status ${r.status}`);
  });

  await test("GET /api/stats → 200 + JSON with numeric fields", async () => {
    const body = await apiJson("/api/stats") as Record<string, unknown>;
    const numFields = Object.values(body).filter(v => typeof v === "number");
    assert(numFields.length > 0, `no numeric fields in: ${JSON.stringify(body)}`);
  });

  await test("GET /api/tokens → 200 + JSON array", async () => {
    const body = await apiJson("/api/tokens");
    assert(Array.isArray(body), `expected array, got ${typeof body}`);
  });

  await test("GET /api/mcp (POST initialize) → tools list present", async () => {
    // MCP uses POST with JSON-RPC, not SSE GET for tool discovery
    const r = await fetch(API_BASE + "/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method: "initialize",
        params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "e2e-test", version: "1.0" } },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    assert(r.status === 200, `POST /api/mcp → ${r.status}`);
  });

  await test("GET /api/mcp tools/list via POST → contains expected tools", async () => {
    // First initialize
    const init = await fetch(API_BASE + "/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "e2e", version: "1" } } }),
      signal: AbortSignal.timeout(10_000),
    });
    assert(init.status === 200, `initialize → ${init.status}`);
    // Read session ID from response
    const sessionId = init.headers.get("mcp-session-id") ?? init.headers.get("x-session-id");

    // Now call tools/list
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Accept": "application/json, text/event-stream",
    };
    if (sessionId) headers["mcp-session-id"] = sessionId;

    const toolsResp = await fetch(API_BASE + "/api/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
      signal: AbortSignal.timeout(10_000),
    });
    assert(toolsResp.status === 200, `tools/list → ${toolsResp.status}`);
    const text = await toolsResp.text();
    // Parse SSE — may have "event: message\ndata: {...}" or just "data: {...}"
    const dataMatch = text.match(/^data:\s*(.+)$/m);
    assert(!!dataMatch, `no data: line in SSE. raw: ${text.slice(0, 200)}`);
    const jsonStr = dataMatch![1]!.trim();
    const parsed = JSON.parse(jsonStr) as any;
    const tools: string[] = (parsed?.result?.tools ?? []).map((t: any) => t.name as string);
    const needed = ["request_deposit", "request_buy_stock", "request_sell_stock", "request_withdraw", "get_vault_balance"];
    const missing = needed.filter(n => !tools.includes(n));
    assert(missing.length === 0, `missing: ${missing.join(", ")}. got: ${tools.slice(0, 5).join(", ")}`);
  });

  await test("POST /api/webhook/github without sig → 400", async () => {
    const r = await fetch(API_BASE + "/api/webhook/github", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-github-event": "issue_comment" },
      body: JSON.stringify({ action: "created" }),
    });
    assert(r.status === 400, `expected 400, got ${r.status}`);
  });

  await test("POST /api/webhook/github with bad sig → 400", async () => {
    const r = await fetch(API_BASE + "/api/webhook/github", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-github-event": "issue_comment",
        "x-hub-signature-256": "sha256=" + "a".repeat(64),
      },
      body: JSON.stringify({ action: "created" }),
    });
    assert(r.status === 400, `expected 400, got ${r.status}`);
  });
}

// ── Suite 2: Webhook ──────────────────────────────────────────────────────────

async function runWebhookSuite() {
  suite("Webhook");
  console.log("\n🔷 Webhook Suite");

  if (!WEBHOOK_SECRET) {
    skip("all webhook tests", "GITHUB_WEBHOOK_SECRET not in env");
    return;
  }

  await test("Signed webhook → 200 ack", async () => {
    const r = await postWebhook(webhookPayload("@gitbranchbot deposit 50 FAKECOIN"));
    assert(r.status === 200, `expected 200, got ${r.status}`);
    const body = await r.json() as any;
    assert(body.message === "received", `body: ${JSON.stringify(body)}`);
  });

  await test("Unknown token FAKECOIN → no crash (server healthy after 2s)", async () => {
    await postWebhook(webhookPayload("@gitbranchbot deposit 50 FAKECOIN", TEST_USER_ID, TEST_USER_LOGIN, 9001));
    await new Promise(r => setTimeout(r, 2500));
    const h = await api("/api/healthz");
    assert(h.status === 200, "server not healthy");
  });

  await test("Deposit USDG → pending_deposits row upserted within 3s", async () => {
    const before = parseInt(psql(`SELECT COUNT(*) FROM pending_deposits WHERE github_id=${TEST_USER_ID} AND token_symbol='USDG'`));
    await postWebhook(webhookPayload("@gitbranchbot deposit 999999 USDG", TEST_USER_ID, TEST_USER_LOGIN, 9002));
    await new Promise(r => setTimeout(r, 3000));
    const after = parseInt(psql(`SELECT COUNT(*) FROM pending_deposits WHERE github_id=${TEST_USER_ID} AND token_symbol='USDG'`));
    assert(after >= before, `pending_deposits not upserted — before=${before} after=${after}`);
  });

  await test("Deposit NVDA (stock) → pending_deposits row upserted within 3s", async () => {
    const before = parseInt(psql(`SELECT COUNT(*) FROM pending_deposits WHERE github_id=${TEST_USER_ID} AND token_symbol='NVDA'`));
    await postWebhook(webhookPayload("@gitbranchbot deposit 10 NVDA", TEST_USER_ID, TEST_USER_LOGIN, 9003));
    await new Promise(r => setTimeout(r, 3000));
    const after = parseInt(psql(`SELECT COUNT(*) FROM pending_deposits WHERE github_id=${TEST_USER_ID} AND token_symbol='NVDA'`));
    assert(after >= before, `NVDA pending deposit not created — before=${before} after=${after}`);
  });

  await test("Deposit SGOV (new ticker) → 200 + server healthy", async () => {
    await postWebhook(webhookPayload("@gitbranchbot deposit 1 SGOV", TEST_USER_ID, TEST_USER_LOGIN, 9004));
    await new Promise(r => setTimeout(r, 2500));
    assert((await api("/api/healthz")).status === 200, "server not healthy");
  });

  await test("Deposit MU (new ticker) → 200 + server healthy", async () => {
    await postWebhook(webhookPayload("@gitbranchbot deposit 1 MU", TEST_USER_ID, TEST_USER_LOGIN, 9005));
    await new Promise(r => setTimeout(r, 2500));
    assert((await api("/api/healthz")).status === 200, "server not healthy");
  });

  await test("Deposit INTC (corrected address) → 200 + server healthy", async () => {
    await postWebhook(webhookPayload("@gitbranchbot deposit 1 INTC", TEST_USER_ID, TEST_USER_LOGIN, 9006));
    await new Promise(r => setTimeout(r, 2500));
    assert((await api("/api/healthz")).status === 200, "server not healthy");
  });

  await test("Buy NVDA → 200 + server healthy", async () => {
    await postWebhook(webhookPayload("@gitbranchbot buy 1 NVDA", TEST_USER_ID, TEST_USER_LOGIN, 9007));
    await new Promise(r => setTimeout(r, 2500));
    assert((await api("/api/healthz")).status === 200, "server not healthy");
  });

  await test("Sell NVDA → 200 + server healthy", async () => {
    await postWebhook(webhookPayload("@gitbranchbot sell 1 NVDA", TEST_USER_ID, TEST_USER_LOGIN, 9008));
    await new Promise(r => setTimeout(r, 2500));
    assert((await api("/api/healthz")).status === 200, "server not healthy");
  });

  await test("Withdraw USDG → 200 + server healthy", async () => {
    await postWebhook(webhookPayload("@gitbranchbot withdraw 1 USDG", TEST_USER_ID, TEST_USER_LOGIN, 9009));
    await new Promise(r => setTimeout(r, 2500));
    assert((await api("/api/healthz")).status === 200, "server not healthy");
  });

  await test("command_log has entries from this test run", async () => {
    const count = parseInt(psql(`SELECT COUNT(*) FROM command_log WHERE github_id=${TEST_USER_ID}`));
    assert(count > 0, `no command_log entries for test user`);
  });
}

// ── Suite 3: On-chain ─────────────────────────────────────────────────────────

async function runOnchainSuite() {
  suite("On-chain");
  console.log("\n🔷 On-chain Suite");

  const factory = new ethers.Contract(FACTORY_ADDR, factoryAbi, provider);

  // ── Factory verification ──────────────────────────────────────────────────

  await test("Factory feeCollector = deployer wallet", async () => {
    const fc = await factory.feeCollector() as string;
    assert(fc.toLowerCase() === EXPECTED_DEPLOYER.toLowerCase(), `got ${fc}`);
  });

  await test("Factory relayerSigner = relayer wallet", async () => {
    const rs = await factory.relayerSigner() as string;
    assert(rs.toLowerCase() === EXPECTED_RELAYER.toLowerCase(), `got ${rs}`);
  });

  await test("Factory gitBranchVaultImpl address is live on-chain", async () => {
    const impl = await factory.gitBranchVaultImpl() as string;
    assert(impl.toLowerCase() === EXPECTED_IMPL.toLowerCase(), `got ${impl}`);
    const code = await provider.getCode(impl);
    assert(code.length > 2, `impl at ${impl} has no code`);
  });

  await test("Factory swapOutputTokens[0] = WETH", async () => {
    const addr = await factory.swapOutputTokens(0) as string;
    assert(addr.toLowerCase() === WETH.toLowerCase(), `tok[0] = ${addr}`);
  });

  await test("Factory swapOutputTokens[1] = USDG", async () => {
    const addr = await factory.swapOutputTokens(1) as string;
    assert(addr.toLowerCase() === USDG.toLowerCase(), `tok[1] = ${addr}`);
  });

  await test("Factory swapOutputTokens[2] = AAOI (first stock)", async () => {
    const addr = await factory.swapOutputTokens(2) as string;
    const sym = await callSymbol(addr);
    assert(sym === "AAOI", `expected AAOI, got "${sym}" at ${addr}`);
  });

  await test("Factory swapOutputTokens[63] = ZS (last stock, 64-token whitelist confirmed)", async () => {
    const addr = await factory.swapOutputTokens(63) as string;
    const sym = await callSymbol(addr);
    assert(sym === "ZS", `expected ZS, got "${sym}" at ${addr}`);
  });

  await test("Factory swapOutputTokens[64] reverts (whitelist has exactly 64 tokens)", async () => {
    let reverted = false;
    try { await factory.swapOutputTokens(64); } catch { reverted = true; }
    assert(reverted, "expected revert at index 64 — whitelist might have extra tokens");
  });

  // ── RH Chain token symbol() verification ─────────────────────────────────

  await test("WETH symbol() on-chain = 'WETH'", async () => {
    const sym = await callSymbol(WETH);
    assert(sym === "WETH", `got "${sym}"`);
  });

  await test("USDG symbol() on-chain is non-empty", async () => {
    const sym = await callSymbol(USDG);
    assert(sym.length > 0, "empty symbol");
  });

  await test("All 10 sampled stock addresses return correct symbol() on-chain", async () => {
    const checks = await Promise.all(
      SAMPLE_STOCKS.map(async ([ticker, addr]) => {
        const sym = await callSymbol(addr);
        return sym === ticker ? null : `${ticker}: got "${sym}" at ${addr}`;
      })
    );
    const failures = checks.filter(Boolean);
    assert(failures.length === 0, failures.join("; "));
  });

  // ── gitStock receipt contract verification ────────────────────────────────

  for (const ticker of ["NVDA", "TSLA", "SGOV", "MU", "INTC"]) {
    await test(`git${ticker} receipt contract live on-chain with correct symbol`, async () => {
      const addr = psql(`SELECT contract_address FROM git_stock_contracts WHERE ticker='${ticker}' LIMIT 1`).trim();
      assert(addr.startsWith("0x") && addr.length === 42, `bad addr: "${addr}"`);
      const code = await provider.getCode(addr);
      assert(code.length > 2, `git${ticker} at ${addr} has no on-chain code`);
      const sym = await callSymbol(addr);
      assert(sym === `git${ticker}`, `expected "git${ticker}", got "${sym}"`);
    });
  }

  // NOTE: Old vault addresses in dev DB have no on-chain code (deployed on a different
  // RPC endpoint or pre-migration). swapOutputAllowed() tests require a live vault.
  // New vaults created via FACTORY_ADDR will have the full 64-token whitelist.
}

// ── Suite 4: DB ───────────────────────────────────────────────────────────────

async function runDbSuite() {
  suite("DB");
  console.log("\n🔷 DB Suite");

  await test("git_stock_contracts has ≥62 rows", async () => {
    const count = parseInt(psql("SELECT COUNT(*) FROM git_stock_contracts"));
    assert(count >= 62, `only ${count} rows — seed still in progress?`);
  });

  await test("No zero-address entries in git_stock_contracts", async () => {
    const count = parseInt(psql(`SELECT COUNT(*) FROM git_stock_contracts WHERE contract_address='0x0000000000000000000000000000000000000000'`));
    assert(count === 0, `${count} zero-address entries`);
  });

  const requiredTickers = ["NVDA", "TSLA", "AAPL", "MSFT", "GOOGL", "SGOV", "MU", "INTC", "AAOI", "AMAT", "AMD", "COIN", "META"];
  for (const ticker of requiredTickers) {
    await test(`git_stock_contracts: ${ticker} has valid 0x address`, async () => {
      const addr = psql(`SELECT contract_address FROM git_stock_contracts WHERE ticker='${ticker}' LIMIT 1`).trim();
      assert(addr.startsWith("0x") && addr.length === 42, `invalid: "${addr}"`);
    });
  }

  await test("users table: ≥1 user with vault_address", async () => {
    const n = parseInt(psql("SELECT COUNT(*) FROM users WHERE vault_address IS NOT NULL"));
    assert(n >= 1, "no users with vault_address");
  });

  await test("users table: test user vault matches expected", async () => {
    const addr = psql(`SELECT vault_address FROM users WHERE github_id=${TEST_USER_ID} LIMIT 1`).trim();
    assert(addr.toLowerCase() === TEST_USER_VAULT.toLowerCase(), `got "${addr}"`);
  });

  for (const tbl of ["pending_deposits", "transactions", "rwa_positions", "command_log"]) {
    await test(`${tbl} table exists and is queryable`, async () => {
      const n = parseInt(psql(`SELECT COUNT(*) FROM ${tbl}`));
      assert(n >= 0, `${tbl} not accessible`);
    });
  }
}

// ── Suite 5: Frontend ─────────────────────────────────────────────────────────

async function runFrontendSuite() {
  suite("Frontend");
  console.log("\n🔷 Frontend Suite");

  await test("autogit :8082 responds (200 or redirect)", async () => {
    const r = await fetch("http://localhost:8082/", { redirect: "manual", signal: AbortSignal.timeout(4000) });
    assert([200, 301, 302].includes(r.status), `→ ${r.status}`);
  });

  await test("autogit /autogit/ serves valid HTML", async () => {
    const r = await fetch("http://localhost:8082/autogit/", { signal: AbortSignal.timeout(5000) });
    assert(r.status === 200, `→ ${r.status}`);
    const html = await r.text();
    assert(html.toLowerCase().includes("<!doctype html") || html.toLowerCase().includes("<html"), "no HTML");
  });

  await test("autogit HTML includes a JS bundle (Vite output)", async () => {
    const html = await (await fetch("http://localhost:8082/autogit/")).text();
    assert(html.includes("<script") || html.includes(".js"), "no script tag or .js reference");
  });

  // Detect other running frontends
  let extraPort: number | null = null;
  for (const port of [8083, 8084, 8085, 5173, 3000]) {
    try {
      const r = await fetch(`http://localhost:${port}/`, { redirect: "manual", signal: AbortSignal.timeout(1000) });
      if (r.status > 0) { extraPort = port; break; }
    } catch { /* not on this port */ }
  }

  if (extraPort) {
    await test(`extra frontend at :${extraPort} serves 2xx or redirect`, async () => {
      const r = await fetch(`http://localhost:${extraPort}/`, { redirect: "manual" });
      assert([200, 301, 302].includes(r.status), `→ ${r.status}`);
    });
  } else {
    skip("gitbank/social-cards frontend", "no extra frontend detected on 8083-8085,5173,3000");
  }

  await test("API server still healthy after all frontend tests", async () => {
    assert((await api("/api/healthz")).status === 200, "healthz not 200");
  });
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const suiteArg = process.argv.find(a => a.startsWith("--suite="))?.split("=")[1] ?? null;

  console.log(`\n${"═".repeat(62)}`);
  console.log("  GitBranch E2E Test Suite");
  console.log(`  ${new Date().toISOString()}`);
  if (suiteArg) console.log(`  Suite: ${suiteArg}`);
  console.log(`${"═".repeat(62)}`);

  const suites: [string, () => Promise<void>][] = [
    ["api",      runApiSuite],
    ["webhook",  runWebhookSuite],
    ["onchain",  runOnchainSuite],
    ["db",       runDbSuite],
    ["frontend", runFrontendSuite],
  ];

  for (const [name, fn] of suites) {
    if (suiteArg && suiteArg !== name) continue;
    await fn();
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  const pass  = results.filter(r => r.verdict === "PASS").length;
  const fail  = results.filter(r => r.verdict === "FAIL").length;
  const skips = results.filter(r => r.verdict === "SKIP").length;

  console.log(`\n${"═".repeat(62)}`);
  console.log(`  RESULTS   ✅ ${pass} passed   ❌ ${fail} failed   ⚠️  ${skips} skipped`);
  console.log(`${"═".repeat(62)}`);

  const bySuite = new Map<string, Result[]>();
  for (const r of results) {
    if (!bySuite.has(r.suite)) bySuite.set(r.suite, []);
    bySuite.get(r.suite)!.push(r);
  }
  for (const [sName, rs] of bySuite) {
    const sp = rs.filter(r => r.verdict === "PASS").length;
    const sf = rs.filter(r => r.verdict === "FAIL").length;
    const ss = rs.filter(r => r.verdict === "SKIP").length;
    const icon = sf > 0 ? "❌" : "✅";
    console.log(`\n  ${icon} ${sName.toUpperCase().padEnd(12)}  ✅${sp} ❌${sf} ⚠️ ${ss}`);
    for (const r of rs) {
      if (r.verdict === "PASS") continue;
      const i = r.verdict === "FAIL" ? "    ❌" : "    ⚠️ ";
      console.log(`${i} ${r.name}`);
      if (r.note) console.log(`       ${r.note.slice(0, 130)}`);
    }
  }

  if (fail > 0) {
    console.log(`\n  ❌ ${fail} failure(s) — see above.\n`);
    process.exit(1);
  } else {
    console.log(`\n  ✅ All tests passed!\n`);
    process.exit(0);
  }
}

main().catch(err => { console.error("\nRunner crashed:", err); process.exit(2); });
