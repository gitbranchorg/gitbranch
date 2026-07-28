export type {
  X402PaymentOption,
  X402PaymentPayload,
  X402ApiResponse,
  PayX402Options,
} from "./types.js";

export { fetchX402Requirements, atomicToHuman } from "./requirements.js";
export { signEip3009Authorization }              from "./sign.js";
export { sendX402Request }                       from "./client.js";

import type { Hex }            from "viem";
import type { PayX402Options } from "./types.js";
import type { X402ApiResponse } from "./types.js";
import { fetchX402Requirements }    from "./requirements.js";
import { signEip3009Authorization } from "./sign.js";
import { sendX402Request }          from "./client.js";

/**
 * One-call helper: probe URL for x402 requirements, sign EIP-3009 authorization,
 * and send the paid request.
 *
 * @param url        - x402-protected endpoint URL
 * @param privateKey - Hex private key of the payer (must hold the required token)
 * @param options    - Optional overrides (amount, chainId, method, body)
 */
export async function payX402(
  url: string,
  privateKey: Hex,
  options: PayX402Options = {},
): Promise<X402ApiResponse> {
  const req = await fetchX402Requirements(url);
  if (!req) throw new Error(`No x402 payment required at ${url}`);

  const amount  = options.amount  ?? BigInt(req.maxAmountRequired);
  const chainId = options.chainId ?? 8453;
  const method  = options.method  ?? req.probeMethod;
  const body    = options.body    ?? req.retryBody;

  const payload = await signEip3009Authorization(privateKey, req, amount, chainId);

  return sendX402Request(url, payload, method, body);
}
