import type { X402PaymentPayload, X402ApiResponse } from "./types.js";

/**
 * Send an HTTP request with the x402 payment header attached.
 *
 * x402 v2: header name is PAYMENT-SIGNATURE (v1 used X-PAYMENT).
 */
export async function sendX402Request(
  url: string,
  paymentPayload: X402PaymentPayload,
  method: "GET" | "POST" = "GET",
  body?: unknown,
): Promise<X402ApiResponse> {
  const encoded = Buffer.from(JSON.stringify(paymentPayload)).toString("base64");

  const paymentHeaderName =
    paymentPayload.x402Version === 2 ? "PAYMENT-SIGNATURE" : "X-PAYMENT";

  const headers: Record<string, string> = {
    [paymentHeaderName]: encoded,
    "Content-Type": "application/json",
  };

  const res = await fetch(url, {
    method,
    headers,
    signal: AbortSignal.timeout(20_000),
    ...(body !== undefined && method === "POST" ? { body: JSON.stringify(body) } : {}),
  });

  const text           = await res.text();
  const paymentResponse = res.headers.get("PAYMENT-RESPONSE") ?? undefined;

  return { status: res.status, body: text, paymentResponse };
}
