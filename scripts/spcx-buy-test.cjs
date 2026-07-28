#!/usr/bin/env node
/**
 * SPCX Buy Test — Direct from Solana Relayer
 *
 * Flow:
 *   1. Load relayer keypair from SOLANA_RELAYER_KEY
 *   2. Check balances (SOL + USDC)
 *   3. If USDC < 2, swap SOL → 3 USDC via Jupiter Ultra
 *   4. Buy SPCX with 2 USDC via Jupiter Ultra RFQ (Ondo solver)
 *
 * No CCTP bridge needed — uses relayer Solana wallet directly.
 *
 * Run: node scripts/spcx-buy-test.cjs
 */
"use strict";

const WEB3 = "/home/runner/workspace/lib/jupiter/node_modules/@solana/web3.js/lib/index.cjs.js";
const BS58 = "/home/runner/workspace/node_modules/.pnpm/bs58@6.0.0/node_modules/bs58/src/cjs/index.cjs";

const JUPITER_ULTRA_API = "https://api.jup.ag/ultra/v1";
const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const SOL_MINT  = "So11111111111111111111111111111111111111112";
const SPCX_MINT = "wzAyQTorWyoVXuJKj2x8EqKEGJpS13z6EWE9z5Aondo";
const SPCX_SYMBOL = "SPCXon";

const SPL_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const ASSOC_TOKEN_PROGRAM = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";

function log(msg) { console.log(`[${new Date().toISOString().slice(11,19)}] ${msg}`); }
function ok(msg)  { console.log(`  \x1b[32m✓\x1b[0m ${msg}`); }
function fail(msg){ console.log(`  \x1b[31m✗\x1b[0m ${msg}`); }
function info(msg){ console.log(`  \x1b[36m→\x1b[0m ${msg}`); }

async function main() {
  const { Keypair, Connection, PublicKey, VersionedTransaction } = require(WEB3);
  const bs58Raw = require(BS58);
  const bs58 = bs58Raw.default ?? bs58Raw;

  // ── Load relayer keypair ────────────────────────────────────────────────────
  const relayerKey = process.env["SOLANA_RELAYER_KEY"];
  if (!relayerKey) {
    console.error("SOLANA_RELAYER_KEY not set");
    process.exit(1);
  }
  const keypair = Keypair.fromSecretKey(bs58.decode(relayerKey));
  const pubkey = keypair.publicKey.toBase58();
  log(`Relayer: ${pubkey}`);

  const rpcUrl = process.env["SOLANA_RPC_URL"] ?? "https://api.mainnet-beta.solana.com";
  const connection = new Connection(rpcUrl, "confirmed");

  // ── Check balances ──────────────────────────────────────────────────────────
  const solLamports = await connection.getBalance(keypair.publicKey, "confirmed");
  const solBalance = solLamports / 1e9;
  info(`SOL balance: ${solBalance.toFixed(6)} SOL`);

  // Check USDC ATA
  let usdcBalance = 0;
  let usdcAtaPubkey = null;
  try {
    const tokenAccts = await connection.getParsedTokenAccountsByOwner(
      keypair.publicKey,
      { mint: new PublicKey(USDC_MINT) },
    );
    if (tokenAccts.value.length > 0) {
      const info2 = tokenAccts.value[0].account.data.parsed.info;
      usdcBalance = parseFloat(info2.tokenAmount.uiAmountString ?? "0");
      usdcAtaPubkey = tokenAccts.value[0].pubkey.toBase58();
      info(`USDC balance: ${usdcBalance} USDC (ATA: ${usdcAtaPubkey.slice(0,8)}...)`);
    } else {
      info(`USDC balance: 0 (no ATA)`);
    }
  } catch(e) {
    info(`USDC check failed: ${e.message}`);
  }

  // ── Step 1: Get USDC if needed ──────────────────────────────────────────────
  if (usdcBalance < 2) {
    const solNeeded = 0.03; // ~$4.5 USDC at ~$150/SOL
    if (solBalance < solNeeded + 0.01) {
      fail(`Not enough SOL to swap (have ${solBalance.toFixed(4)} SOL, need ~${solNeeded + 0.01})`);
      process.exit(1);
    }

    const swapLamports = Math.floor(solNeeded * 1e9); // 0.02 SOL
    log(`Step 1: Swap ${solNeeded} SOL → USDC via Jupiter Ultra...`);

    const orderRes1 = await fetchUltraOrder(SOL_MINT, USDC_MINT, BigInt(swapLamports), pubkey);
    info(`Quote: ${solNeeded} SOL → ${(parseInt(orderRes1.outAmount) / 1e6).toFixed(4)} USDC`);
    info(`Router: ${orderRes1.router ?? "?"} | gasless: ${orderRes1.gasless}`);

    const txHash1 = await signAndExecute(keypair, orderRes1, Keypair, VersionedTransaction, bs58);
    ok(`SOL→USDC swap: ${txHash1}`);
    info(`Basescan: https://solscan.io/tx/${txHash1}`);

    // Wait for confirmation
    await new Promise(r => setTimeout(r, 4000));

    // Re-check USDC balance
    const tokenAccts2 = await connection.getParsedTokenAccountsByOwner(
      keypair.publicKey,
      { mint: new PublicKey(USDC_MINT) },
    );
    if (tokenAccts2.value.length > 0) {
      const info3 = tokenAccts2.value[0].account.data.parsed.info;
      usdcBalance = parseFloat(info3.tokenAmount.uiAmountString ?? "0");
      ok(`USDC after swap: ${usdcBalance} USDC`);
    }
  } else {
    ok(`USDC already funded: ${usdcBalance} USDC — skipping SOL→USDC swap`);
  }

  if (usdcBalance < 2) {
    fail(`Still < 2 USDC after swap (${usdcBalance}). Aborting.`);
    process.exit(1);
  }

  // ── Step 2: Buy SPCX with 2 USDC ───────────────────────────────────────────
  const buyAmount = 2_000_000n; // 2 USDC (6 decimals)
  log(`Step 2: Buy ${SPCX_SYMBOL} with 2 USDC via Jupiter Ultra RFQ (Ondo)...`);

  const orderRes2 = await fetchUltraOrder(USDC_MINT, SPCX_MINT, buyAmount, pubkey);
  const spcxOut = parseInt(orderRes2.outAmount) / 1e9;
  info(`Quote: 2 USDC → ${spcxOut.toFixed(6)} ${SPCX_SYMBOL}`);
  info(`Maker (Ondo solver): ${orderRes2.maker ?? "?"}`);
  info(`gasless: ${orderRes2.gasless} | swapType: ${orderRes2.swapType ?? "?"}`);
  info(`expireAt: ${orderRes2.expireAt ? new Date(parseInt(orderRes2.expireAt) * 1000).toISOString() : "?"}`);

  const txHash2 = await signAndExecute(keypair, orderRes2, Keypair, VersionedTransaction, bs58);

  if (txHash2) {
    ok(`SPCX buy confirmed!`);
    ok(`Tx: ${txHash2}`);
    ok(`Solscan: https://solscan.io/tx/${txHash2}`);
    info(`Received: ~${spcxOut.toFixed(6)} ${SPCX_SYMBOL}`);
    info(`SPCX price: ~$${(2 / spcxOut).toFixed(2)} per share`);
  }

  // ── Step 3: Check SPCX balance ──────────────────────────────────────────────
  await new Promise(r => setTimeout(r, 4000));
  log(`Step 3: Checking ${SPCX_SYMBOL} balance...`);
  try {
    const token2022Accts = await connection.getParsedTokenAccountsByOwner(
      keypair.publicKey,
      { programId: new PublicKey(TOKEN_2022_PROGRAM) },
    );
    const spcxAcct = token2022Accts.value.find(a =>
      a.account.data.parsed.info.mint === SPCX_MINT
    );
    if (spcxAcct) {
      const amt = spcxAcct.account.data.parsed.info.tokenAmount.uiAmountString;
      ok(`${SPCX_SYMBOL} balance: ${amt}`);
    } else {
      info(`No ${SPCX_SYMBOL} ATA found yet (may need more confirmation time)`);
    }
  } catch(e) {
    info(`Balance check: ${e.message}`);
  }

  console.log("\n\x1b[32m=== SPCX BUY TEST COMPLETE ===\x1b[0m");
}

// ── Jupiter Ultra helpers ──────────────────────────────────────────────────────

async function fetchUltraOrder(inputMint, outputMint, amount, takerPubkey) {
  const url = new URL(`${JUPITER_ULTRA_API}/order`);
  url.searchParams.set("inputMint", inputMint);
  url.searchParams.set("outputMint", outputMint);
  url.searchParams.set("amount", amount.toString());
  url.searchParams.set("taker", takerPubkey);

  const res = await fetch(url.toString());
  const text = await res.text();

  let data;
  try { data = JSON.parse(text); } catch { throw new Error(`Jupiter Ultra: non-JSON response: ${text.slice(0,200)}`); }

  if (!res.ok || data.error) {
    throw new Error(`Jupiter Ultra order failed (${res.status}): ${data.error ?? text.slice(0,200)}`);
  }
  if (!data.transaction) {
    throw new Error(`Jupiter Ultra: no transaction in response. Full: ${JSON.stringify(data).slice(0,300)}`);
  }
  return data;
}

async function signAndExecute(keypair, order, _Keypair, VersionedTransaction, bs58) {
  // Deserialize pre-built transaction
  const txBuf = Buffer.from(order.transaction, "base64");
  const tx = VersionedTransaction.deserialize(txBuf);

  // Sign with relayer keypair
  tx.sign([keypair]);

  // Serialize signed tx
  const signedBase64 = Buffer.from(tx.serialize()).toString("base64");

  // POST to Jupiter Ultra execute
  const execRes = await fetch(`${JUPITER_ULTRA_API}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      signedTransaction: signedBase64,
      requestId: order.requestId,
    }),
  });

  const execText = await execRes.text();
  let execData;
  try { execData = JSON.parse(execText); } catch { throw new Error(`Execute: non-JSON: ${execText.slice(0,200)}`); }

  // Jupiter Ultra returns "signature" (not "txid")
  const txSig = execData.signature ?? execData.txid;
  if (execData.status === "Success" && txSig) {
    return txSig;
  }

  // Not a hard failure — log full response and throw
  throw new Error(
    `Jupiter Ultra execute: status=${execData.status ?? "?"} error=${execData.error ?? "?"}\n` +
    `Full response: ${execText.slice(0,500)}`
  );
}

main().catch(e => {
  console.error("\n\x1b[31mFAIL:\x1b[0m", e.message);
  process.exit(1);
});
