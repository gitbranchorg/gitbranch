/**
 * Example: pay an x402 v2 API endpoint using @gitbank/x402
 *
 * This example queries a search API that requires x402 payment.
 * The payer signs an EIP-3009 authorization on-chain using their private key.
 *
 * Requirements:
 *   - Node.js 20+
 *   - PAYER_PRIVATE_KEY env var (hex, 0x-prefixed)
 *   - Payer address must hold enough USDC on Base Mainnet
 *
 * Run:
 *   PAYER_PRIVATE_KEY=0x... npx tsx examples/exa-search.ts
 */

import { payX402, fetchX402Requirements, atomicToHuman } from "../src/index.js";
import type { Hex } from "viem";

const PRIVATE_KEY = process.env["PAYER_PRIVATE_KEY"] as Hex | undefined;
if (!PRIVATE_KEY) throw new Error("PAYER_PRIVATE_KEY env var required");

const TARGET_URL = "https://api.exa.ai/search";
const QUERY_BODY = { query: "x402 payment protocol", numResults: 3 };

async function main() {
  console.log("Probing", TARGET_URL, "for x402 requirements...");
  const req = await fetchX402Requirements(TARGET_URL);
  if (!req) {
    console.log("No x402 payment required.");
    return;
  }

  console.log("Payment required:");
  console.log("  asset:   ", req.asset);
  console.log("  network: ", req.network);
  console.log("  amount:  ", atomicToHuman(req.maxAmountRequired), "USDC");
  console.log("  payTo:   ", req.payTo);

  console.log("\nSigning EIP-3009 authorization and sending paid request...");

  const result = await payX402(TARGET_URL, PRIVATE_KEY, {
    method: "POST",
    body:   QUERY_BODY,
  });

  console.log("\nResponse status:", result.status);
  if (result.status === 200) {
    const data = JSON.parse(result.body);
    console.log("Results:", JSON.stringify(data, null, 2).slice(0, 800));
  } else {
    console.error("Error body:", result.body);
  }
}

main().catch(console.error);
