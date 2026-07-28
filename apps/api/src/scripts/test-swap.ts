/**
 * On-chain buy/sell stock E2E test — ~$1 worth of WETH
 *
 * Flow:
 *   1. Generate (or reload) test keypair + encrypt
 *   2. Deploy vault for test github ID 88888888
 *   3. Wrap 0.003 ETH → WETH (deployer)
 *   4. Send 0.0015 WETH deployer → vault
 *   5. gitShield WETH
 *   6. gitSwap WETH → NVDA  (buy ~$1 worth)
 *   7. Assert NVDA balance > 0
 *   8. gitSwap NVDA → WETH  (sell all)
 *   9. Assert WETH returned > 0
 *
 * Run:
 *   pnpm --filter @workspace/api-server exec tsx src/scripts/test-swap.ts
 */

import {
  createWalletClient,
  http,
  fallback,
  parseAbi,
  encodeFunctionData,
  defineChain,
  formatEther,
  parseEther,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import type { Address, Hex } from "viem";
import fs from "node:fs";
import path from "node:path";

import {
  publicClient,
  FACTORY_ADDRESS,
  deployVault,
  callVault,
  buildSwapRouterData,
  computeSwapNetAmount,
  readVaultBalance,
  readVaultNonce,
  readErc20Balance,
  waitForTxConfirmation,
  getDeployerAddress,
  sendErc20FromDeployer,
} from "../lib/relayer.js";
import { generateKeypair, encryptPrivateKey } from "../lib/key-engine.js";

// ── Constants ──────────────────────────────────────────────────────────────────

// 88888885 — fresh ID for new factory with dynamic-approve vault
const TEST_GITHUB_ID = 88888885n;
const WETH   = "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73" as Address;
// NVDA (18 dec) — real stock token, tradeable via Uniswap V3 SwapRouter02 on RH chain.
// Pool: NVDA/WETH fee=500 → 0x62AB521f71431f78ac374CdbadC6cda3c8916b6C (live liquidity ✅)
// lib/rh-swap now calls Uniswap V3 directly; 0x is no longer used for vault swaps.
const NVDA   = "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC" as Address;

// Amount of ETH to wrap → WETH (only triggered when deployer WETH is insufficient)
const WRAP_ETH   = parseEther("0.003");
// Amount of WETH to send into vault — keep small to leave ETH for gas
const VAULT_FUND = parseEther("0.001");
// Amount of WETH to spend buying NVDA
const BUY_AMOUNT = parseEther("0.0003");
// Minimum ETH needed just for gas (not for wrapping — WETH may already exist)
const MIN_ETH_FOR_GAS = parseEther("0.001");

// State file so keypair survives re-runs (keypair is encrypted with master key)
const STATE_FILE = path.resolve(import.meta.dirname, "../../../../.test-vault-state.json");

const robinhoodNetwork = defineChain({
  id: 4663,
  name: "Robinhood Network",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.mainnet.chain.robinhood.com"] } },
});

// ── Logging helpers ────────────────────────────────────────────────────────────

function log(msg: string) { console.log(`[${new Date().toISOString().slice(11,23)}] ${msg}`); }
function ok(msg: string)  { console.log(`✅ ${msg}`); }
function fail(msg: string): never { console.error(`❌ FAIL: ${msg}`); process.exit(1); }
function assert(cond: boolean, msg: string): asserts cond { if (!cond) fail(msg); }

// ── WETH deposit helper ────────────────────────────────────────────────────────

const WETH_ABI = parseAbi(["function deposit() payable", "function balanceOf(address) view returns (uint256)"]);

async function wrapEth(amountWei: bigint): Promise<void> {
  const pk  = process.env["DEPLOYER_PRIVATE_KEY"] as Hex;
  const acct = privateKeyToAccount(pk);
  const wc   = createWalletClient({
    account: acct,
    chain:   robinhoodNetwork,
    transport: fallback([
      http(process.env["ROBINHOOD_RPC_URL"] ?? ""),
      http("https://rpc.mainnet.chain.robinhood.com"),
    ]),
  });

  const nonce = await publicClient.getTransactionCount({ address: acct.address, blockTag: "pending" });
  const latestBlock = await publicClient.getBlock({ blockTag: "latest" });
  const baseFee = latestBlock.baseFeePerGas ?? 1_000_000n;
  const priorityFee = 200_000_000n; // 0.2 gwei
  const maxFee = baseFee * 2n + priorityFee;

  const data = encodeFunctionData({ abi: WETH_ABI, functionName: "deposit" });
  const gasEst = await publicClient.estimateGas({ account: acct.address, to: WETH, data, value: amountWei });

  const txHash = await wc.sendTransaction({
    to: WETH, data, value: amountWei, nonce,
    gas: (gasEst * 130n) / 100n,
    maxFeePerGas: maxFee,
    maxPriorityFeePerGas: priorityFee,
  });

  log(`WETH deposit tx: ${txHash}`);
  await waitForTxConfirmation(txHash);
}

// ── Factory ABI (minimal) ──────────────────────────────────────────────────────

const FACTORY_ABI_MINI = parseAbi([
  "function hasVault(uint256) view returns (bool)",
  "function getVaultByGithubId(uint256) view returns (address)",
]);

// ── State management ───────────────────────────────────────────────────────────

interface State { encryptedPk: string; vaultAddress: string }

function loadState(): State | null {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as State;
  } catch {
    return null;
  }
}

function saveState(s: State) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2));
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  console.log("\n══════════════════════════════════════════════");
  console.log("  GitBranch On-chain Buy/Sell Stock Test");
  console.log(`  Test vault github_id: ${TEST_GITHUB_ID}`);
  console.log("══════════════════════════════════════════════\n");

  // ── Preflight ────────────────────────────────────────────────────────────────

  const deployerAddr = getDeployerAddress();
  const deployerEth  = await publicClient.getBalance({ address: deployerAddr });
  log(`Deployer: ${deployerAddr}`);
  log(`Deployer ETH: ${formatEther(deployerEth)}`);
  assert(deployerEth > MIN_ETH_FOR_GAS, `Deployer ETH too low: ${formatEther(deployerEth)} — need ≥${formatEther(MIN_ETH_FOR_GAS)} for gas`);

  const deployerWeth = await readErc20Balance(WETH, deployerAddr);
  log(`Deployer WETH: ${formatEther(deployerWeth)}`);

  // ── Step 1: Deploy vault (idempotent) ─────────────────────────────────────

  let vaultAddress: Address;
  let encryptedPk: string;

  const hasVault = await publicClient.readContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI_MINI,
    functionName: "hasVault",
    args: [TEST_GITHUB_ID],
  }) as boolean;

  if (hasVault) {
    vaultAddress = await publicClient.readContract({
      address: FACTORY_ADDRESS,
      abi: FACTORY_ABI_MINI,
      functionName: "getVaultByGithubId",
      args: [TEST_GITHUB_ID],
    }) as Address;
    const saved = loadState();
    if (!saved) fail(`Vault exists at ${vaultAddress} but no saved keypair — can't sign. Delete vault or restore state file.`);
    encryptedPk  = saved.encryptedPk;
    ok(`Reusing existing vault: ${vaultAddress}`);
  } else {
    log("Deploying new vault...");
    const { privateKey, address: ownerAddress } = generateKeypair();
    encryptedPk = encryptPrivateKey(privateKey);
    log(`Test owner address: ${ownerAddress}`);

    // Save keypair FIRST — vault address filled in after confirmation
    saveState({ encryptedPk, vaultAddress: "0x0000000000000000000000000000000000000000" });

    const deployTx = await deployVault(encryptedPk, TEST_GITHUB_ID, ownerAddress as Address);
    log(`Deploy tx: ${deployTx.txHash}`);
    await waitForTxConfirmation(deployTx.txHash, 90_000);

    // RPC may lag — poll until factory state reflects the new vault
    log("Waiting for factory to register vault...");
    for (let i = 0; i < 20; i++) {
      const addr = await publicClient.readContract({
        address: FACTORY_ADDRESS,
        abi: FACTORY_ABI_MINI,
        functionName: "getVaultByGithubId",
        args: [TEST_GITHUB_ID],
      }) as Address;
      if (addr !== "0x0000000000000000000000000000000000000000") {
        vaultAddress = addr;
        break;
      }
      await new Promise(r => setTimeout(r, 1500));
    }
    assert(
      vaultAddress !== "0x0000000000000000000000000000000000000000",
      `Factory never returned vault address after 30s — tx may have failed: ${deployTx.txHash}`,
    );

    saveState({ encryptedPk, vaultAddress });
    ok(`Vault deployed: ${vaultAddress}`);
  }

  log(`Vault address: ${vaultAddress}`);

  // ── Step 2: Wrap ETH → WETH (skip if deployer already has enough) ─────────

  const wethNeeded = VAULT_FUND + parseEther("0.0005"); // fund + buffer
  const wethBefore = await readErc20Balance(WETH, deployerAddr);

  if (wethBefore < wethNeeded) {
    log(`Wrapping ${formatEther(WRAP_ETH)} ETH → WETH...`);
    await wrapEth(WRAP_ETH);
    const wethAfter = await readErc20Balance(WETH, deployerAddr);
    ok(`WETH wrapped. Deployer WETH: ${formatEther(wethAfter)}`);
    assert(wethAfter > 0n, "WETH balance still 0 after deposit — deposit() may not work on this WETH");
  } else {
    ok(`Deployer already has ${formatEther(wethBefore)} WETH — skip wrap`);
  }

  // ── Step 3: Fund vault with WETH ──────────────────────────────────────────

  const vaultWethBefore = await readVaultBalance(vaultAddress, WETH);
  log(`Vault WETH locked balance: ${formatEther(vaultWethBefore)}`);

  if (vaultWethBefore < BUY_AMOUNT) {
    log(`Sending ${formatEther(VAULT_FUND)} WETH to vault...`);
    const sendTx = await sendErc20FromDeployer(WETH, vaultAddress, VAULT_FUND);
    log(`Send tx: ${sendTx.txHash}`);
    await waitForTxConfirmation(sendTx.txHash);
    ok(`WETH sent to vault`);

    // gitShield — lock the WETH inside the vault
    log("gitShielding WETH in vault...");
    const nonce   = await readVaultNonce(vaultAddress);
    const shieldTx = await callVault(encryptedPk, vaultAddress, TEST_GITHUB_ID, "gitShield", [WETH, VAULT_FUND, nonce]);
    log(`gitShield tx: ${shieldTx.txHash}`);
    await waitForTxConfirmation(shieldTx.txHash);

    const lockedWeth = await readVaultBalance(vaultAddress, WETH);
    ok(`Vault WETH locked: ${formatEther(lockedWeth)}`);
    assert(lockedWeth > 0n, `gitShield failed — locked balance still 0`);
  } else {
    ok(`Vault already funded (${formatEther(vaultWethBefore)} WETH locked) — skip fund`);
  }

  // ── Step 4: BUY NVDA with WETH ────────────────────────────────────────────
  // Uses Uniswap V3 SwapRouter02 directly (0xCaf681a66D020601342297493863E78C959E5cb2).
  // lib/rh-swap probes fee tiers [500, 3000, 100, 10000] and picks the best quote.
  // NVDA/WETH fee=500 pool: 0x62AB521f71431f78ac374CdbadC6cda3c8916b6C ✅

  log(`\n── BUY NVDA with ${formatEther(BUY_AMOUNT)} WETH ──`);

  const netBuyAmount = computeSwapNetAmount(BUY_AMOUNT);
  log(`Net buy amount after 0.25% vault fee: ${formatEther(netBuyAmount)} WETH`);

  log("Quoting WETH → NVDA via Uniswap V3 QuoterV2...");
  let buyRouter: Address, buyRouterData: Hex, buyMinOut: bigint;
  try {
    ({ routerAddress: buyRouter, routerData: buyRouterData, minAmountOut: buyMinOut } =
      await buildSwapRouterData(WETH, NVDA, netBuyAmount, vaultAddress));
  } catch (err) {
    fail(`Uniswap V3 quote WETH→NVDA failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  log(`  Router:     ${buyRouter}`);
  log(`  Min NVDA:   ${buyMinOut.toString()} wei  (${(Number(buyMinOut) / 1e18).toFixed(8)} NVDA)`);

  log("Executing gitSwap WETH → NVDA...");
  const buyNonce = await readVaultNonce(vaultAddress);
  const buyTx    = await callVault(encryptedPk, vaultAddress, TEST_GITHUB_ID, "gitSwap", [
    WETH, NVDA, BUY_AMOUNT, buyMinOut, buyRouter, buyRouterData, buyNonce,
  ]);
  log(`Buy tx: ${buyTx.txHash}`);
  await waitForTxConfirmation(buyTx.txHash, 90_000);

  const nvdaBal = await readVaultBalance(vaultAddress, NVDA);
  ok(`NVDA locked in vault: ${(Number(nvdaBal) / 1e18).toFixed(8)} NVDA  (${nvdaBal} wei)`);
  assert(nvdaBal > 0n, `Buy failed — vault NVDA balance is still 0`);

  const wethAfterBuy = await readVaultBalance(vaultAddress, WETH);
  log(`Vault WETH after buy: ${formatEther(wethAfterBuy)}`);

  // ── Step 5: SELL NVDA → WETH ──────────────────────────────────────────────

  log(`\n── SELL ${(Number(nvdaBal) / 1e18).toFixed(8)} NVDA → WETH ──`);

  const netSellAmount = computeSwapNetAmount(nvdaBal);
  log(`Net sell amount after fee: ${netSellAmount.toString()} wei`);

  log("Quoting NVDA → WETH via Uniswap V3 QuoterV2...");
  let sellRouter: Address, sellRouterData: Hex, sellMinOut: bigint;
  try {
    ({ routerAddress: sellRouter, routerData: sellRouterData, minAmountOut: sellMinOut } =
      await buildSwapRouterData(NVDA, WETH, netSellAmount, vaultAddress));
  } catch (err) {
    fail(`Uniswap V3 quote NVDA→WETH failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  log(`  Router:     ${sellRouter}`);
  log(`  Min WETH:   ${formatEther(sellMinOut)} WETH`);

  log("Executing gitSwap NVDA → WETH...");
  const sellNonce = await readVaultNonce(vaultAddress);
  const sellTx    = await callVault(encryptedPk, vaultAddress, TEST_GITHUB_ID, "gitSwap", [
    NVDA, WETH, nvdaBal, sellMinOut, sellRouter, sellRouterData, sellNonce,
  ]);
  log(`Sell tx: ${sellTx.txHash}`);
  await waitForTxConfirmation(sellTx.txHash, 90_000);

  const wethAfterSell = await readVaultBalance(vaultAddress, WETH);
  const nvdaAfterSell = await readVaultBalance(vaultAddress, NVDA);
  ok(`WETH locked after sell: ${formatEther(wethAfterSell)}`);
  ok(`NVDA remaining: ${nvdaAfterSell.toString()}`);
  assert(wethAfterSell > 0n, `Sell failed — vault WETH balance is 0 after sell`);

  // ── Summary ────────────────────────────────────────────────────────────────

  console.log("\n══════════════════════════════════════════════");
  console.log("  ✅  REAL STOCK BUY/SELL ON-CHAIN TEST PASSED");
  console.log(`  Token:        NVDA (${NVDA})`);
  console.log(`  Vault:        ${vaultAddress}`);
  console.log(`  Buy tx:       ${buyTx.txHash}`);
  console.log(`  Sell tx:      ${sellTx.txHash}`);
  console.log(`  NVDA bought:  ${(Number(nvdaBal) / 1e18).toFixed(8)}`);
  console.log(`  WETH recvd:   ${formatEther(wethAfterSell)}`);
  console.log(`  Router:       Uniswap V3 SwapRouter02 (RH chain)`);
  console.log("══════════════════════════════════════════════\n");
}

main().catch(err => { console.error("\n💥 Script crashed:", err); process.exit(2); });
