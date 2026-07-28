import type { X402PaymentOption } from "./types.js";

const USDC_ADDRESSES = new Set([
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", // Base Mainnet
  "0x036cbd53842c5426634e7929541ec2318f3dcf7e", // Base Sepolia
]);

async function probeOnce(url: string, method: "GET" | "POST"): Promise<Response | null> {
  try {
    return await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "POST" ? "{}" : undefined,
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return null;
  }
}

/**
 * Probe a URL for x402 payment requirements.
 *
 * Tries GET first; falls back to POST for endpoints that only respond to POST
 * (e.g. search APIs). Normalises the `amount` alias used by some providers
 * to the standard `maxAmountRequired` field.
 *
 * x402 v2 change: the 402 response uses the PAYMENT-REQUIRED header (v1 used X-PAYMENT-REQUIRED).
 * x402 v2 change: `resource` is at the top level of the decoded body, NOT inside each accepts[] item.
 *
 * Returns null if no 402 with a parseable header is found.
 * Throws if the URL is completely unreachable.
 */
export async function fetchX402Requirements(url: string): Promise<X402PaymentOption | null> {
  let res: Response | null = null;
  let probeMethod: "GET" | "POST" = "GET";

  try {
    const getRes = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(10_000),
    });
    if (getRes.status === 402) {
      res = getRes;
      probeMethod = "GET";
    } else {
      const postRes = await probeOnce(url, "POST");
      if (postRes?.status === 402) {
        res = postRes;
        probeMethod = "POST";
      }
    }
  } catch (err) {
    throw new Error(`Could not reach ${url}: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!res || res.status !== 402) return null;

  // v2: PAYMENT-REQUIRED header; v1: X-PAYMENT-REQUIRED
  const raw = res.headers.get("PAYMENT-REQUIRED") ?? res.headers.get("X-PAYMENT-REQUIRED");
  if (!raw) return null;

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(raw, "base64").toString("utf-8"));
  } catch {
    return null;
  }

  const accepts = (decoded as { accepts?: unknown[] }).accepts;
  const rawCandidates: unknown[] = Array.isArray(accepts) && accepts.length > 0
    ? accepts
    : [decoded];

  const extensions = (decoded as {
    extensions?: { bazaar?: { info?: { input?: { method?: string; body?: unknown } } } };
  }).extensions;
  const bazaarMethod = extensions?.bazaar?.info?.input?.method;
  const bazaarBody   = extensions?.bazaar?.info?.input?.body;
  const retryMethod: "GET" | "POST" = bazaarMethod === "POST" ? "POST" : probeMethod;

  // v2: resource is at top level of decoded body
  const topLevelResource = (decoded as { resource?: unknown }).resource;

  const candidates: X402PaymentOption[] = rawCandidates.map((c) => {
    const raw = c as Record<string, unknown>;
    return {
      ...raw,
      maxAmountRequired: String(raw["maxAmountRequired"] ?? raw["amount"] ?? "0"),
      resource: raw["resource"] ?? topLevelResource,
      probeMethod: retryMethod,
      retryBody: bazaarBody ?? undefined,
    } as X402PaymentOption;
  });

  // Prefer Base mainnet (eip155:8453) + USDC
  const baseUSDC = candidates.find(
    (c) => c.network?.includes("8453") && USDC_ADDRESSES.has((c.asset ?? "").toLowerCase()),
  );
  const anyBase = candidates.find((c) => c.network?.includes("8453"));

  return baseUSDC ?? anyBase ?? candidates[0] ?? null;
}

/** Convert x402 atomic USDC amount to human-readable decimal. */
export function atomicToHuman(atomic: string, decimals = 6): number {
  return Number(atomic) / 10 ** decimals;
}
