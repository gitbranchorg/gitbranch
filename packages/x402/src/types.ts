import type { Address, Hex } from "viem";

export type { Address, Hex };

export interface X402PaymentOption {
  scheme: string;
  network: string;
  maxAmountRequired: string;
  /** Full resource field from the top-level 402 body (string URL or object). */
  resource: unknown;
  description?: string;
  mimeType?: string;
  payTo: Address;
  maxTimeoutSeconds: number;
  asset: Address;
  extra?: { name?: string; version?: string };
  /** HTTP method to use when retrying the request with PAYMENT-SIGNATURE header. */
  probeMethod: "GET" | "POST";
  /** Body to include on POST retry (from extensions.bazaar.info.input.body). */
  retryBody?: unknown;
}

export interface X402PaymentPayload {
  x402Version: number;
  /** x402 v2: resource field from the 402 body (string URL or { url, description, mimeType }) */
  resource?: unknown;
  /** x402 v2: full accepted payment requirements */
  accepted?: {
    scheme: string;
    network: string;
    asset: string;
    payTo: string;
    amount: string;
    maxTimeoutSeconds: number;
    extra?: Record<string, unknown>;
  };
  /** x402 v1 compat: top-level scheme */
  scheme?: string;
  /** x402 v1 compat: top-level network */
  network?: string;
  payload: {
    signature: Hex;
    authorization: {
      from: Address;
      to: Address;
      value: string;
      validAfter: string;
      validBefore: string;
      nonce: Hex;
    };
  };
}

export interface X402ApiResponse {
  status: number;
  body: string;
  paymentResponse?: string;
}

export interface PayX402Options {
  /** Override the amount to pay (atomic units). Defaults to maxAmountRequired from 402 response. */
  amount?: bigint;
  /** Chain ID. Defaults to 8453 (Base Mainnet). */
  chainId?: number;
  /** HTTP method for the paid request. Inferred from the 402 probe if not set. */
  method?: "GET" | "POST";
  /** Request body for POST requests. */
  body?: unknown;
}
