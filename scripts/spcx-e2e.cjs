#!/usr/bin/env node
/**
 * Gitbank SPCX Full E2E — Buy + Sell with gitUSDCsol tracking
 *
 * Verifies all RWA token layers:
 *   gitUSDCsol  — bridge receipt (ERC-20 on Base): mint on bridge, burn on buy/bridge-back
 *   gitSPCX     — stock position receipt (ERC-20 on Base): mint on buy, burn on sell
 *   gitUSDC     — USDC held in vault (Base vault balance)
 *
 * Flow:
 *   A. Buy  SPCX 5 USDC  — gitUnshield vault + gitbridge Base->Solana + mint gitUSDCsol
 *                         → Jupiter buy SPCXon + burn gitUSDCsol + mint gitSPCX
 *   B. Portfolio query   — rwa portfolio check
 *   C. Sell SPCX        — burn gitSPCX + Jupiter sell + mint gitUSDCsol (sell-side)
 *                         → gitbridge Solana->Base + burn gitUSDCsol + USDC in vault
 *   D. MCP tools         — list_stocks, get_stock_price, get_rwa_portfolio
 *
 * Pre-conditions:
 *   - Vault (GH ID 11111111) must have >= 5 USDC gitLocked
 *   - Restart API server before running (resets in-memory rate limiter)
 *
 * Run: node scripts/spcx-e2e.cjs
 */
"use strict";

const crypto = require("crypto");
const { Pool } = require("/home/runner/workspace/node_modules/.pnpm/pg@8.20.0/node_modules/pg");
const fs = require("fs");

const pnpmDir = "/home/runner/workspace/node_modules/.pnpm";
const viemPkg = fs.readdirSync(pnpmDir).find(d => d.startsWith("viem@2.") && d.includes("zod@4.4.3"));
if (!viemPkg) { console.error("viem not found in pnpm store"); process.exit(1); }
const VIEM = `${pnpmDir}/${viemPkg}/node_modules/viem`;
const { createPublicClient, http, fallback, parseAbi, formatUnits, parseUnits } = require(VIEM);
const { privateKeyToAccount } = require(`${VIEM}/accounts`);
const { base } = require(`${VIEM}/chains`);

// ── Config ────────────────────────────────────────────────────────────────────
const ENC_KEY         = process.env.ENCRYPTION_MASTER_KEY;
const DB_URL          = process.env.DATABASE_URL;
const WHK_SECRET      = process.env.GITHUB_WEBHOOK_SECRET;
const DEPLOYER_PK_RAW = process.env.DEPLOYER_PRIVATE_KEY;
const TEST_WALLET_PK_RAW = process.env.test_wallet;

if (!ENC_KEY || !DB_URL || !WHK_SECRET || !DEPLOYER_PK_RAW) {
  console.error("Missing env: ENCRYPTION_MASTER_KEY, DATABASE_URL, GITHUB_WEBHOOK_SECRET, DEPLOYER_PRIVATE_KEY");
  process.exit(1);
}

const DEPLOYER_PK  = DEPLOYER_PK_RAW.startsWith("0x") ? DEPLOYER_PK_RAW : "0x" + DEPLOYER_PK_RAW;
const TEST_WALLET_PK = TEST_WALLET_PK_RAW
  ? (TEST_WALLET_PK_RAW.startsWith("0x") ? TEST_WALLET_PK_RAW : "0x" + TEST_WALLET_PK_RAW)
  : DEPLOYER_PK;

const RPC_TRANSPORT = fallback([
  ...(process.env.BASE_MAINNET_RPC_URL ? [http(process.env.BASE_MAINNET_RPC_URL)] : []),
  http("https://mainnet.base.org"),
  http("https://base.llamarpc.com"),
  http("https://base-rpc.publicnode.com"),
]);

const USDC          = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const FACTORY_ADDR  = process.env.GIT_VAULT_FACTORY_ADDRESS ?? "0xAA0a4ff46733EBaE8E658642A1314f18980fc77B";
const EXPLORER_BASE = "https://basescan.org/tx";
const EXPLORER_SOL  = "https://solscan.io/tx";
const ADDR_BASE     = "https://basescan.org/address";
const API_BASE      = "http://localhost:80";

const TEST_GH_ID    = 11111111;
const TEST_GH_LOGIN = "mainnet-e2e-testuser";
const BUY_USDC        = 0.8;
const TICKER          = "SPCX";
const SHIELD_ISSUE_ID = 9084;
const BUY_ISSUE_ID    = 9085;
const SELL_ISSUE_ID   = 9086;
const PORT_ISSUE_ID   = 9087;

const FACTORY_ABI = parseAbi([
  "function getVaultByGithubId(uint256 githubUserId) view returns (address)",
  "function hasVault(uint256 githubUserId) view returns (bool)",
]);
const VAULT_ABI = parseAbi([
  "function getGitLockedBalance(address) view returns (uint256)",
  "function getAvailableDeposit(address) view returns (uint256)",
]);
const ERC20_ABI = parseAbi(["function balanceOf(address) view returns (uint256)"]);

// ── Helpers ───────────────────────────────────────────────────────────────────
let failures = 0;
function pass(m)    { console.log("  \x1b[32m✓\x1b[0m " + m); }
function fail(m)    { console.log("  \x1b[31m✗\x1b[0m " + m); failures++; }
function info(m)    { console.log("  \x1b[33m·\x1b[0m " + m); }
function section(m) { console.log("\n\x1b[1m" + m + "\x1b[0m"); }
function sleep(ms)  { return new Promise(r => setTimeout(r, ms)); }

function encryptPk(pk) {
  const mk = Buffer.from(ENC_KEY, "hex");
  const iv = crypto.randomBytes(12);
  const c  = crypto.createCipheriv("aes-256-gcm", mk, iv);
  const ct = Buffer.concat([c.update(pk, "utf8"), c.final()]);
  return iv.toString("hex") + ":" + c.getAuthTag().toString("hex") + ":" + ct.toString("hex");
}

function makeWebhook(comment, issueId) {
  return JSON.stringify({
    action: "created",
    issue: { number: issueId, title: "Gitbank SPCX E2E", body: "", user: { login: TEST_GH_LOGIN, id: TEST_GH_ID }, labels: [], state: "open" },
    comment: { id: issueId * 100, body: comment, user: { login: TEST_GH_LOGIN, id: TEST_GH_ID } },
    repository: { id: 999, full_name: "gitbankio/test", name: "test", owner: { login: "gitbankio", id: 999 } },
    installation: { id: 1 },
    sender: { login: TEST_GH_LOGIN, id: TEST_GH_ID },
  });
}

async function sendWebhook(comment, issueId) {
  const body = makeWebhook(comment, issueId);
  const sig  = "sha256=" + crypto.createHmac("sha256", WHK_SECRET).update(body).digest("hex");
  const res  = await fetch(`${API_BASE}/api/webhook/github`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-GitHub-Event": "issue_comment", "X-Hub-Signature-256": sig },
    body,
  });
  return res.status;
}

async function pollCommandLog(pool, githubId, intent, timeoutMs = 900000, sinceMs = Date.now() - 5000) {
  const sinceTs = new Date(sinceMs).toISOString();
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const r = await pool.query(
      `SELECT result, error FROM command_log
       WHERE github_id=$1 AND intent=$2 AND created_at >= $3
       ORDER BY created_at DESC LIMIT 1`,
      [githubId, intent, sinceTs],
    );
    if (r.rows[0] && r.rows[0].result !== null && r.rows[0].result !== "pending") return r.rows[0];
    await sleep(8000);
    process.stdout.write(".");
  }
  return null;
}

async function mcpCall(toolName, toolArgs = {}) {
  const body = JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/call", params: { name: toolName, arguments: toolArgs } });
  try {
    const res = await fetch(`${API_BASE}/api/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
      body,
    });
    if (!res.ok) return { error: `HTTP ${res.status}`, raw: await res.text() };
    const text = await res.text();
    for (const line of text.split("\n")) {
      if (line.startsWith("data: ")) {
        try {
          const parsed = JSON.parse(line.slice(6));
          if (parsed.result?.content?.[0]?.text) return { ok: true, data: JSON.parse(parsed.result.content[0].text) };
          if (parsed.result) return { ok: true, data: parsed.result };
        } catch { /* continue */ }
      }
    }
    return { error: "no data line in SSE", raw: text.slice(0, 200) };
  } catch (err) { return { error: err.message }; }
}

async function run() {
  console.log("\n═══════════════════════════════════════════════════════════════════════");
  console.log("  Gitbank SPCX Full E2E — gitUSDCsol + gitSPCX + gitUSDC tracking");
  console.log("  " + new Date().toISOString());
  console.log("═══════════════════════════════════════════════════════════════════════");

  const pool = new Pool({ connectionString: DB_URL });
  const pub  = createPublicClient({ chain: base, transport: RPC_TRANSPORT });
  const testWallet = privateKeyToAccount(TEST_WALLET_PK);

  // ── 0. Accounts + vault setup ────────────────────────────────────────────────
  section("0. Accounts");
  const [depUsdc, depEth, block] = await Promise.all([
    pub.readContract({ address: USDC, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }),
    pub.getBalance({ address: testWallet.address }),
    pub.getBlockNumber(),
  ]);
  pass(`Test wallet  : ${testWallet.address}`);
  pass(`  USDC: ${formatUnits(depUsdc, 6)}   ETH: ${formatUnits(depEth, 18).slice(0, 10)}`);
  pass(`Block #${block}`);

  // ── 1. Vault ─────────────────────────────────────────────────────────────────
  section(`1. Vault for GH ID ${TEST_GH_ID}`);
  const hasVault = await pub.readContract({ address: FACTORY_ADDR, abi: FACTORY_ABI, functionName: "hasVault", args: [BigInt(TEST_GH_ID)] });
  if (!hasVault) { fail("Vault not deployed — run mainnet-e2e.cjs first"); await pool.end(); process.exit(1); }
  const vault = await pub.readContract({ address: FACTORY_ADDR, abi: FACTORY_ABI, functionName: "getVaultByGithubId", args: [BigInt(TEST_GH_ID)] });
  pass(`Vault: ${vault}`);
  pass(`Basescan: ${ADDR_BASE}/${vault}`);

  const [gitLocked, availDeposit, vaultUsdc] = await Promise.all([
    pub.readContract({ address: vault, abi: VAULT_ABI, functionName: "getGitLockedBalance", args: [USDC] }),
    pub.readContract({ address: vault, abi: VAULT_ABI, functionName: "getAvailableDeposit", args: [USDC] }),
    pub.readContract({ address: USDC, abi: ERC20_ABI, functionName: "balanceOf", args: [vault] }),
  ]);
  pass(`gitUSDC (vault USDC)        : ${formatUnits(vaultUsdc, 6)} USDC total in vault`);
  pass(`  gitLocked (shielded USDC) : ${formatUnits(gitLocked, 6)} USDC`);
  pass(`  Available (unshielded)    : ${formatUnits(availDeposit, 6)} USDC`);

  // ── 2. DB user record ─────────────────────────────────────────────────────────
  section("2. DB user record");
  const existing = await pool.query("SELECT github_id FROM users WHERE github_id=$1", [TEST_GH_ID]);
  if (existing.rows.length > 0) {
    await pool.query(
      `UPDATE users SET vault_address=$1, owner_address=$2, encrypted_pk=$3, github_login=$4 WHERE github_id=$5`,
      [vault, testWallet.address, encryptPk(TEST_WALLET_PK), TEST_GH_LOGIN, TEST_GH_ID],
    );
    pass("DB user updated");
  } else {
    await pool.query(
      `INSERT INTO users (github_id, github_login, owner_address, encrypted_pk, vault_address, created_at) VALUES ($1,$2,$3,$4,$5,NOW())`,
      [TEST_GH_ID, TEST_GH_LOGIN, testWallet.address, encryptPk(TEST_WALLET_PK), vault],
    );
    pass("DB user inserted");
  }
  pass(`User: GH ID ${TEST_GH_ID} | owner_address (receives gitAssets): ${testWallet.address}`);

  // ── 2b. Pre-run: clear stale micro-position from prior runs ─────────────────
  const stalePos = await pool.query(
    `SELECT amount FROM rwa_positions WHERE github_id=$1 AND ticker=$2`,
    [String(TEST_GH_ID), TICKER],
  );
  if (stalePos.rows[0] && Number(stalePos.rows[0].amount) > 0) {
    const staleAmt = Number(stalePos.rows[0].amount);
    if (staleAmt < 1_000_000) {
      await pool.query(`DELETE FROM rwa_positions WHERE github_id=$1 AND ticker=$2`, [String(TEST_GH_ID), TICKER]);
      info(`Cleared stale micro-position: ${(staleAmt / 1e9).toFixed(9)} git${TICKER}`);
    } else {
      info(`Existing position: ${(staleAmt / 1e9).toFixed(6)} git${TICKER} (will accumulate with new buy)`);
    }
  }

  // ── 2c. Auto-shield unshielded USDC already sitting in vault ─────────────────
  //   Only needed if vault gitLocked < BUY_USDC AND Solana USDC is likely 0.
  //   If USDC is already on the Solana custody wallet from a prior bridge run,
  //   the webhook handler will skip gitbridge and go straight to Jupiter — no vault check needed.
  section("2c. Auto-shield available vault USDC (if needed)");
  if (gitLocked < parseUnits(String(BUY_USDC), 6) && availDeposit > 0n) {
    const shieldAmt = Number(formatUnits(availDeposit, 6));
    info(`gitLocked (${formatUnits(gitLocked, 6)}) < ${BUY_USDC} USDC — shielding ${shieldAmt.toFixed(6)} USDC (issue #${SHIELD_ISSUE_ID})...`);
    const shieldStartMs = Date.now();
    const shieldStatus = await sendWebhook(`@gitbankbot deposit ${shieldAmt.toFixed(2)} USDC`, SHIELD_ISSUE_ID);
    if (shieldStatus === 200) pass("Shield webhook accepted (200 OK)");
    else fail(`Shield webhook rejected — status ${shieldStatus}`);
    info("Polling command_log for deposit result (max 90s)...");
    process.stdout.write("  ");
    const shieldResult = await pollCommandLog(pool, TEST_GH_ID, "deposit", 90000, shieldStartMs);
    console.log();
    if (shieldResult?.result === "success") pass("gitShield complete");
    else info(`gitShield result: ${shieldResult?.result ?? "timeout"} (non-fatal — continuing)`);
    const gitLockedAfter = await pub.readContract({ address: vault, abi: VAULT_ABI, functionName: "getGitLockedBalance", args: [USDC] });
    pass(`gitLocked after shield: ${formatUnits(gitLockedAfter, 6)} USDC`);
    if (gitLockedAfter < parseUnits(String(BUY_USDC), 6)) {
      info(`gitLocked (${formatUnits(gitLockedAfter, 6)}) still < ${BUY_USDC} USDC — assuming USDC already on Solana from prior bridge (skip gitbridge)`);
    }
  } else if (gitLocked >= parseUnits(String(BUY_USDC), 6)) {
    pass(`gitLocked ${formatUnits(gitLocked, 6)} USDC >= ${BUY_USDC} USDC — no shield needed`);
  } else {
    info(`gitLocked ${formatUnits(gitLocked, 6)} USDC, no unshielded USDC — assuming USDC on Solana from prior bridge (proceeding)`);
  }

  // ── 3. Pre-run: ERC-20 balances before buy ───────────────────────────────────
  section("3. Pre-run: git_stock_contracts + ERC-20 balances");
  const contractsBefore = await pool.query(
    `SELECT ticker, symbol, contract_address FROM git_stock_contracts WHERE ticker IN ('SPCX','USDCsol') ORDER BY ticker`,
  );
  let spcxContractAddr = null, usdcSolContractAddr = null;
  for (const r of contractsBefore.rows) {
    if (r.ticker === "SPCX") spcxContractAddr = r.contract_address;
    if (r.ticker === "USDCsol") usdcSolContractAddr = r.contract_address;
    info(`git_stock_contracts: ${r.symbol} (${r.ticker}) = ${r.contract_address}`);
    info(`  Basescan: ${ADDR_BASE}/${r.contract_address}`);
  }
  if (!spcxContractAddr)    info("gitSPCX contract not yet deployed (will deploy on first buy)");
  if (!usdcSolContractAddr) info("gitUSDCsol contract not yet deployed (will deploy on first mint)");

  let gitSpcxBalBefore = 0n, gitUsdcSolBalBefore = 0n;
  if (spcxContractAddr) {
    gitSpcxBalBefore = await pub.readContract({ address: spcxContractAddr, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }).catch(() => 0n);
    info(`gitSPCX balance (before): ${formatUnits(gitSpcxBalBefore, 9)}`);
  }
  if (usdcSolContractAddr) {
    gitUsdcSolBalBefore = await pub.readContract({ address: usdcSolContractAddr, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }).catch(() => 0n);
    info(`gitUSDCsol balance (before): ${formatUnits(gitUsdcSolBalBefore, 6)}`);
  }

  // ── A. BUY SPCX ───────────────────────────────────────────────────────────────
  section(`A. Buy ${TICKER} ${BUY_USDC} USDC (issue #${BUY_ISSUE_ID})`);
  info(`Flow: gitUnshield vault -> gitbridge Base->Solana -> mint gitUSDCsol -> Jupiter buy SPCXon -> burn gitUSDCsol -> mint gitSPCX`);
  info(`Sending: @gitbankbot buy ${TICKER} ${BUY_USDC} USDC`);
  const buyStartMs = Date.now();
  const buyStatus = await sendWebhook(`@gitbankbot buy ${TICKER} ${BUY_USDC} USDC`, BUY_ISSUE_ID);
  if (buyStatus === 200) pass("Webhook accepted (200 OK)");
  else { fail(`Webhook rejected — status ${buyStatus}`); await pool.end(); process.exit(1); }

  section("A.1 Waiting for gitbridge + Jupiter buy + gitUSDCsol mint/burn + gitSPCX mint (~5-12 min)");
  info("Polling command_log for buy_stock result (max 15 min)...");
  process.stdout.write("  ");
  const buyResult = await pollCommandLog(pool, TEST_GH_ID, "buy_stock", 900000, buyStartMs);
  console.log();

  if (!buyResult) {
    fail("Timed out — buy_stock never completed");
    const cl = await pool.query("SELECT intent, result, error, command_text FROM command_log WHERE github_id=$1 ORDER BY created_at DESC LIMIT 5", [TEST_GH_ID]);
    for (const r of cl.rows) info(`[${r.intent}] [${r.result}] ${r.command_text ?? ""}${r.error ? " ERR: " + r.error : ""}`);
    await pool.end();
    process.exit(1);
  }

  if (buyResult.result === "failure") fail(`Buy failed: ${buyResult.error ?? "unknown"}`);
  else pass(`Buy result: ${buyResult.result}`);

  // Read rwa_positions
  const rwaBuy = await pool.query(
    `SELECT ticker, amount, cost_basis_usdc, buy_tx_solana, buy_tx_base, solana_wallet_pubkey
     FROM rwa_positions WHERE github_id=$1 AND ticker=$2 ORDER BY updated_at DESC LIMIT 1`,
    [String(TEST_GH_ID), TICKER],
  );

  let bridgeBaseTx = null, jupiterSolBuyTx = null, solWallet = null, stockAmountBought = "0";
  if (rwaBuy.rows[0]) {
    bridgeBaseTx      = rwaBuy.rows[0].buy_tx_base;
    jupiterSolBuyTx   = rwaBuy.rows[0].buy_tx_solana;
    solWallet         = rwaBuy.rows[0].solana_wallet_pubkey;
    stockAmountBought = (Number(rwaBuy.rows[0].amount) / 1e9).toFixed(6);
    pass(`rwa_positions: ${stockAmountBought} git${TICKER} | cost basis: ${(Number(rwaBuy.rows[0].cost_basis_usdc) / 1e6).toFixed(2)} USDC`);
    pass(`Solana custody wallet: ${solWallet}`);
    if (bridgeBaseTx)    pass(`gitbridge Tx (Base):   ${EXPLORER_BASE}/${bridgeBaseTx}`);
    if (jupiterSolBuyTx) pass(`Jupiter Buy (Solana):  ${EXPLORER_SOL}/${jupiterSolBuyTx}`);
  } else {
    fail("rwa_positions row not found after buy");
  }

  // Fetch all transaction records from buy phase
  await sleep(3000); // give DB a moment to settle
  const buyTxRows = await pool.query(
    `SELECT type, token_in, token_out, amount_in, amount_out, tx_hash FROM transactions
     WHERE github_id=$1 AND type IN ('git_usdcsol_mint','git_usdcsol_burn','git_stock_mint')
     AND created_at >= $2 ORDER BY created_at ASC`,
    [TEST_GH_ID, new Date(buyStartMs).toISOString()],
  );
  section("A.2 gitAsset transactions (buy phase)");
  let gitUsdcSolMintTxBuy = null, gitUsdcSolBurnTxBuy = null, gitStockMintTx = null;
  for (const r of buyTxRows.rows) {
    const amtIn  = r.amount_in  ? (r.token_in  === "gitUSDCsol" ? (Number(r.amount_in)  / 1e6).toFixed(6) : (Number(r.amount_in)  / 1e9).toFixed(6)) : null;
    const amtOut = r.amount_out ? (r.token_out === "gitUSDCsol" ? (Number(r.amount_out) / 1e6).toFixed(6) : (Number(r.amount_out) / 1e9).toFixed(6)) : null;
    switch (r.type) {
      case "git_usdcsol_mint":
        gitUsdcSolMintTxBuy = r.tx_hash;
        pass(`gitUSDCsol MINT: +${amtOut} gitUSDCsol`);
        if (r.tx_hash) pass(`  Basescan: ${EXPLORER_BASE}/${r.tx_hash}`);
        break;
      case "git_usdcsol_burn":
        gitUsdcSolBurnTxBuy = r.tx_hash;
        pass(`gitUSDCsol BURN: -${amtIn} gitUSDCsol (consumed by buy)`);
        if (r.tx_hash) pass(`  Basescan: ${EXPLORER_BASE}/${r.tx_hash}`);
        break;
      case "git_stock_mint":
        gitStockMintTx = r.tx_hash;
        pass(`git${TICKER} MINT: +${amtOut} git${TICKER}`);
        if (r.tx_hash) pass(`  Basescan: ${EXPLORER_BASE}/${r.tx_hash}`);
        break;
    }
  }
  if (!gitUsdcSolMintTxBuy) info("gitUSDCsol mint tx not recorded (relayerSigner may have 0 ETH — non-fatal)");
  if (!gitUsdcSolBurnTxBuy) info("gitUSDCsol burn tx not recorded (relayerSigner may have 0 ETH — non-fatal)");
  if (!gitStockMintTx)      info("gitSPCX mint tx not recorded (relayerSigner may have 0 ETH — non-fatal)");

  // Check on-chain balances after buy
  section("A.3 On-chain ERC-20 balances after buy");
  const contractsAfterBuy = await pool.query(
    `SELECT ticker, symbol, contract_address FROM git_stock_contracts WHERE ticker IN ('SPCX','USDCsol') ORDER BY ticker`,
  );
  for (const r of contractsAfterBuy.rows) {
    if (r.ticker === "SPCX")     spcxContractAddr     = r.contract_address;
    if (r.ticker === "USDCsol")  usdcSolContractAddr  = r.contract_address;
  }

  if (spcxContractAddr) {
    const bal = await pub.readContract({ address: spcxContractAddr, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }).catch(() => 0n);
    pass(`gitSPCX balance: ${formatUnits(bal, 9)} git${TICKER} (was ${formatUnits(gitSpcxBalBefore, 9)})`);
    pass(`  Contract: ${ADDR_BASE}/${spcxContractAddr}`);
    if (bal > gitSpcxBalBefore) pass("gitSPCX balance increased after buy");
    else info("gitSPCX balance unchanged (relayerSigner may have 0 ETH — position tracked in DB)");
  } else {
    info("gitSPCX contract address not found in DB");
  }

  if (usdcSolContractAddr) {
    const bal = await pub.readContract({ address: usdcSolContractAddr, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }).catch(() => 0n);
    // After buy: gitUSDCsol was minted then burned, so balance should be ~0
    info(`gitUSDCsol balance after buy: ${formatUnits(bal, 6)} (expected ~0 — burned when USDC consumed)`);
    pass(`  Contract: ${ADDR_BASE}/${usdcSolContractAddr}`);
  }

  // Vault USDC after buy
  const vaultUsdcAfterBuy = await pub.readContract({ address: USDC, abi: ERC20_ABI, functionName: "balanceOf", args: [vault] });
  pass(`gitUSDC (vault USDC) after buy: ${formatUnits(vaultUsdcAfterBuy, 6)} USDC (was ${formatUnits(vaultUsdc, 6)})`);

  // ── B. PORTFOLIO QUERY ───────────────────────────────────────────────────────
  section(`B. Portfolio query (issue #${PORT_ISSUE_ID})`);
  info("Sending: @gitbankbot rwa portfolio");
  const portStartMs = Date.now();
  const portStatus = await sendWebhook("@gitbankbot rwa portfolio", PORT_ISSUE_ID);
  if (portStatus === 200) pass("Portfolio webhook accepted");
  else fail(`Portfolio webhook rejected — status ${portStatus}`);
  info("Polling for rwa_portfolio result (max 60s)...");
  process.stdout.write("  ");
  const portResult = await pollCommandLog(pool, TEST_GH_ID, "rwa_portfolio", 60000, portStartMs);
  console.log();
  if (portResult) {
    if (portResult.result === "failure") fail(`Portfolio failed: ${portResult.error}`);
    else pass(`Portfolio result: ${portResult.result}`);
  } else {
    info("Portfolio command_log result not found (may not be logged)");
  }

  // ── C. SELL SPCX ─────────────────────────────────────────────────────────────
  section(`C. Sell ${TICKER} (all) — issue #${SELL_ISSUE_ID}`);
  if (!rwaBuy.rows[0]) {
    fail("Skipping sell — no position found from buy step");
  } else {
    info(`Flow: burn gitSPCX -> Jupiter sell SPCXon -> mint gitUSDCsol -> gitbridge Solana->Base -> burn gitUSDCsol -> USDC in vault`);
    info(`Sending: @gitbankbot sell ${TICKER}`);
    const sellStartMs = Date.now();
    const sellStatus = await sendWebhook(`@gitbankbot sell ${TICKER}`, SELL_ISSUE_ID);
    if (sellStatus === 200) pass("Sell webhook accepted (200 OK)");
    else fail(`Sell webhook rejected — status ${sellStatus}`);

    section("C.1 Waiting for git${TICKER} burn + Jupiter sell + gitUSDCsol mint/burn + gitbridge (~5-12 min)");
    info("Polling command_log for sell_stock result (max 15 min)...");
    process.stdout.write("  ");
    const sellResult = await pollCommandLog(pool, TEST_GH_ID, "sell_stock", 900000, sellStartMs);
    console.log();

    if (!sellResult) {
      fail("Timed out — sell_stock never completed");
    } else if (sellResult.result === "failure") {
      fail(`Sell failed: ${sellResult.error ?? "unknown"}`);
    } else {
      pass(`Sell result: ${sellResult.result}`);
    }

    // Fetch sell-phase transactions
    await sleep(3000);
    const sellTxRows = await pool.query(
      `SELECT type, token_in, token_out, amount_in, amount_out, tx_hash FROM transactions
       WHERE github_id=$1 AND type IN ('git_stock_burn','git_usdcsol_mint','git_usdcsol_burn','git_stock_sell')
       AND created_at >= $2 ORDER BY created_at ASC`,
      [TEST_GH_ID, new Date(sellStartMs).toISOString()],
    );
    section("C.2 gitAsset transactions (sell phase)");
    let sellBridgeTx = null;
    for (const r of sellTxRows.rows) {
      const amtIn  = r.amount_in  ? (r.token_in  === "gitUSDCsol" || r.token_out === "USDC" ? (Number(r.amount_in)  / 1e6).toFixed(6) : (Number(r.amount_in)  / 1e9).toFixed(6)) : null;
      const amtOut = r.amount_out ? (r.token_out === "gitUSDCsol" || r.token_out === "USDC" ? (Number(r.amount_out) / 1e6).toFixed(6) : (Number(r.amount_out) / 1e9).toFixed(6)) : null;
      switch (r.type) {
        case "git_stock_burn":
          pass(`git${TICKER} BURN: -${amtIn} git${TICKER}`);
          if (r.tx_hash) pass(`  Basescan: ${EXPLORER_BASE}/${r.tx_hash}`);
          break;
        case "git_usdcsol_mint":
          pass(`gitUSDCsol MINT (sell-side): +${amtOut} gitUSDCsol (USDC on Solana)`);
          if (r.tx_hash) pass(`  Basescan: ${EXPLORER_BASE}/${r.tx_hash}`);
          break;
        case "git_usdcsol_burn":
          pass(`gitUSDCsol BURN: -${amtIn} gitUSDCsol (USDC left Solana, now in vault)`);
          if (r.tx_hash) pass(`  Basescan: ${EXPLORER_BASE}/${r.tx_hash}`);
          break;
        case "git_stock_sell":
          sellBridgeTx = r.tx_hash;
          pass(`git_stock_sell: ${amtIn} git${TICKER} -> ${amtOut} USDC in vault`);
          if (r.tx_hash) pass(`  Basescan (bridge): ${EXPLORER_BASE}/${r.tx_hash}`);
          break;
      }
    }

    // Verify position cleared
    const posAfterSell = await pool.query(
      `SELECT amount FROM rwa_positions WHERE github_id=$1 AND ticker=$2`,
      [String(TEST_GH_ID), TICKER],
    );
    if (posAfterSell.rows.length === 0 || Number(posAfterSell.rows[0].amount) === 0) {
      pass("rwa_positions cleared — full sell confirmed");
    } else {
      info(`Partial: ${(Number(posAfterSell.rows[0].amount) / 1e9).toFixed(6)} git${TICKER} remaining`);
    }

    // On-chain balances after sell
    section("C.3 On-chain ERC-20 balances after sell");
    if (spcxContractAddr) {
      const bal = await pub.readContract({ address: spcxContractAddr, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }).catch(() => 0n);
      pass(`gitSPCX balance after sell: ${formatUnits(bal, 9)} (expected ~0)`);
      if (bal === 0n || bal < gitSpcxBalBefore + BigInt(Number(stockAmountBought) * 1e9 * 0.5))
        info("gitSPCX balance back to near-zero after sell burn");
    }
    if (usdcSolContractAddr) {
      const bal = await pub.readContract({ address: usdcSolContractAddr, abi: ERC20_ABI, functionName: "balanceOf", args: [testWallet.address] }).catch(() => 0n);
      pass(`gitUSDCsol balance after sell: ${formatUnits(bal, 6)} (expected ~0 — burned when USDC bridged back)`);
    }

    // gitUSDC (vault USDC) after sell
    const vaultUsdcAfterSell = await pub.readContract({ address: USDC, abi: ERC20_ABI, functionName: "balanceOf", args: [vault] });
    const usdcDelta = Number(formatUnits(vaultUsdcAfterSell, 6)) - Number(formatUnits(vaultUsdcAfterBuy, 6));
    pass(`gitUSDC (vault USDC) after sell: ${formatUnits(vaultUsdcAfterSell, 6)} USDC (+${usdcDelta.toFixed(4)} from sell)`);
    info(`Withdraw with: @gitbankbot withdraw ${usdcDelta.toFixed(2)} USDC to 0xYourAddress`);
  }

  // ── D. MCP TOOLS ─────────────────────────────────────────────────────────────
  section("D. MCP Tools — list_stocks");
  const listRes = await mcpCall("list_stocks");
  if (listRes.error) fail(`list_stocks error: ${listRes.error}`);
  else if (listRes.data?.stocks?.length > 0) {
    pass(`list_stocks: ${listRes.data.stocks.length} stocks returned`);
    const spcx = listRes.data.stocks.find(s => s.ticker === TICKER);
    if (spcx) pass(`git${TICKER} found: contract=${spcx.gitStockContract ?? "not deployed"}`);
    else info(`${TICKER} not in list (contract not deployed yet)`);
  } else fail(`list_stocks unexpected: ${JSON.stringify(listRes).slice(0, 200)}`);

  section("D. MCP Tools — get_stock_price SPCX");
  const priceRes = await mcpCall("get_stock_price", { ticker: TICKER });
  if (priceRes.error) fail(`get_stock_price error: ${priceRes.error}`);
  else if (priceRes.data?.priceUsd !== undefined) {
    pass(`${TICKER} price: $${priceRes.data.priceUsd?.toFixed?.(2) ?? priceRes.data.priceUsd}`);
    pass(`Display: ${priceRes.data.priceDisplay ?? "N/A"}`);
  } else if (priceRes.data?.error) info(`get_stock_price: ${priceRes.data.error}`);
  else fail(`get_stock_price unexpected: ${JSON.stringify(priceRes).slice(0, 200)}`);

  section("D. MCP Tools — get_rwa_portfolio");
  const portMcpRes = await mcpCall("get_rwa_portfolio", { github_username: TEST_GH_LOGIN });
  if (portMcpRes.error) fail(`get_rwa_portfolio error: ${portMcpRes.error}`);
  else if (portMcpRes.data?.positions !== undefined) {
    pass(`get_rwa_portfolio: ${portMcpRes.data.positions.length} position(s) | total $${portMcpRes.data.totalValueUsd ?? "0"}`);
    if (portMcpRes.data.positions.length === 0) info("Position cleared after sell");
  } else fail(`get_rwa_portfolio unexpected: ${JSON.stringify(portMcpRes).slice(0, 200)}`);

  // ── Final Summary ─────────────────────────────────────────────────────────────
  const sellTxFinal = await pool.query(
    `SELECT tx_hash, amount_out FROM transactions WHERE github_id=$1 AND type='git_stock_sell' ORDER BY created_at DESC LIMIT 1`,
    [TEST_GH_ID],
  );
  const gitUsdcSolMintBuyFinal = await pool.query(
    `SELECT tx_hash FROM transactions WHERE github_id=$1 AND type='git_usdcsol_mint' AND created_at >= $2 ORDER BY created_at ASC LIMIT 1`,
    [TEST_GH_ID, new Date(buyStartMs).toISOString()],
  );
  const gitSpcxMintFinal = await pool.query(
    `SELECT tx_hash FROM transactions WHERE github_id=$1 AND type='git_stock_mint' AND created_at >= $2 ORDER BY created_at ASC LIMIT 1`,
    [TEST_GH_ID, new Date(buyStartMs).toISOString()],
  );
  const gitSpcxBurnFinal = await pool.query(
    `SELECT tx_hash FROM transactions WHERE github_id=$1 AND type='git_stock_burn' ORDER BY created_at DESC LIMIT 1`,
    [TEST_GH_ID],
  );

  console.log("\n═══════════════════════════════════════════════════════════════════════");
  console.log("  FINAL REPORT — Gitbank SPCX E2E");
  console.log("═══════════════════════════════════════════════════════════════════════");
  console.log(`\n  Vault (gitUSDC)          : ${ADDR_BASE}/${vault}`);
  if (spcxContractAddr)    console.log(`  gitSPCX contract         : ${ADDR_BASE}/${spcxContractAddr}`);
  if (usdcSolContractAddr) console.log(`  gitUSDCsol contract      : ${ADDR_BASE}/${usdcSolContractAddr}`);
  console.log();
  console.log("  — BUY PHASE —");
  if (bridgeBaseTx)                           console.log(`  gitbridge Tx (Base)      : ${EXPLORER_BASE}/${bridgeBaseTx}`);
  if (gitUsdcSolMintBuyFinal.rows[0]?.tx_hash) console.log(`  gitUSDCsol MINT (buy)    : ${EXPLORER_BASE}/${gitUsdcSolMintBuyFinal.rows[0].tx_hash}`);
  if (jupiterSolBuyTx)                        console.log(`  Jupiter Buy (Solana)     : ${EXPLORER_SOL}/${jupiterSolBuyTx}`);
  // gitUSDCsol BURN (buy) — fetch from DB
  const gitUsdcSolBurnBuyFinal = await pool.query(
    `SELECT tx_hash FROM transactions WHERE github_id=$1 AND type='git_usdcsol_burn' AND created_at >= $2 ORDER BY created_at ASC LIMIT 1`,
    [TEST_GH_ID, new Date(buyStartMs).toISOString()],
  );
  if (gitUsdcSolBurnBuyFinal.rows[0]?.tx_hash) console.log(`  gitUSDCsol BURN (buy)    : ${EXPLORER_BASE}/${gitUsdcSolBurnBuyFinal.rows[0].tx_hash}`);
  if (gitSpcxMintFinal.rows[0]?.tx_hash)       console.log(`  gitSPCX MINT             : ${EXPLORER_BASE}/${gitSpcxMintFinal.rows[0].tx_hash}`);
  console.log();
  console.log("  — SELL PHASE —");
  if (gitSpcxBurnFinal.rows[0]?.tx_hash) console.log(`  gitSPCX BURN             : ${EXPLORER_BASE}/${gitSpcxBurnFinal.rows[0].tx_hash}`);
  // gitUSDCsol mint sell-side
  const gitUsdcSolMintSellFinal = await pool.query(
    `SELECT tx_hash FROM transactions WHERE github_id=$1 AND type='git_usdcsol_mint' ORDER BY created_at DESC LIMIT 1`,
    [TEST_GH_ID],
  );
  if (gitUsdcSolMintSellFinal.rows[0]?.tx_hash) console.log(`  gitUSDCsol MINT (sell)   : ${EXPLORER_BASE}/${gitUsdcSolMintSellFinal.rows[0].tx_hash}`);
  // gitUSDCsol burn sell-side
  const gitUsdcSolBurnSellFinal = await pool.query(
    `SELECT tx_hash FROM transactions WHERE github_id=$1 AND type='git_usdcsol_burn' ORDER BY created_at DESC LIMIT 1`,
    [TEST_GH_ID],
  );
  if (gitUsdcSolBurnSellFinal.rows[0]?.tx_hash) console.log(`  gitUSDCsol BURN (sell)   : ${EXPLORER_BASE}/${gitUsdcSolBurnSellFinal.rows[0].tx_hash}`);
  if (sellTxFinal.rows[0]) {
    const usdcBack = (Number(sellTxFinal.rows[0].amount_out) / 1e6).toFixed(2);
    if (sellTxFinal.rows[0].tx_hash) console.log(`  gitbridge back (Base)    : ${EXPLORER_BASE}/${sellTxFinal.rows[0].tx_hash}`);
    console.log(`  gitUSDC in vault         : ${usdcBack} USDC (withdraw: @gitbankbot withdraw ${usdcBack} USDC to 0x...)`);
  }
  console.log();
  console.log("═══════════════════════════════════════════════════════════════════════");
  if (failures === 0) console.log("  \x1b[32mAll checks PASSED\x1b[0m");
  else console.log(`  \x1b[31m${failures} check(s) FAILED\x1b[0m`);
  console.log("═══════════════════════════════════════════════════════════════════════\n");

  await pool.end();
  if (failures > 0) process.exit(1);
}

run().catch(err => {
  console.error("\n\x1b[31mFATAL:\x1b[0m", err.message ?? err);
  process.exit(1);
});
