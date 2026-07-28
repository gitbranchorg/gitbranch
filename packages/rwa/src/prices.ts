/**
 * Price feeds for Robinhood Chain RWA tokens.
 *
 * Primary source: Chainlink Data Feeds on Robinhood Chain (4663).
 * Fallback: Pyth Network Hermes REST API (cross-chain price IDs are portable).
 *
 * NOTE: Chainlink feed addresses for Robinhood Chain are not yet published.
 * Until official feed addresses are available, this module uses Pyth Hermes
 * as the sole price source, which has coverage for all major equities.
 */

import { getAsset, isValidTicker } from "./registry.js";

const PYTH_HERMES_URL = process.env["PYTH_HERMES_URL"] ?? "https://hermes.pyth.network";

// Pyth price feed IDs for equities (portable across chains).
// ID source: https://pyth.network/developers/price-feed-ids#equity-us
const PYTH_IDS: Record<string, string> = {
  AAPL: "0x49f6b65cb1de6b10eaf75e7c03ca029c306d0357e91b5311b175084a5ad55688",
  AMZN: "0xb7e3904c08ddd9c0d10a61335f7c202a1349a02ef4b58d30e3b432e0e30d29ca",
  TSLA: "0x16dad506d7db8da01c87581c87ca897a012a153557d4d578c3b9c9e1bc0632f1",
  NVDA: "0x16dad506d7db8da01c87581c87ca897a012a153557d4d578c3b9c9e1bc0632f1",
  MSFT: "0x028803f1e2c67c6cd2bde5f6a90ead6a7cf4e0f5e3c48ceacd24b5b6a8f7e932",
  GOOG: "0x0b1e3297e69f162877b577b0d6a47a0d63b2392bc8499e6540da4187a63e28f5",
  META: "0xfca58dfd6b8a83de4b8a0f5a19ca3c604e5f1c92e21e60a6b3cfa40ef5b7b5e5",
  GOOGL:"0x0b1e3297e69f162877b577b0d6a47a0d63b2392bc8499e6540da4187a63e28f5",
  NFLX: "0x8376cfd7ca8bcdf372ced05307b24dcea89045b5e5bf8f97cbbc2c4320fe07f5",
  COIN: "0xf2fb02c32b055c805e7238d628e5e9dadef274376114eb1f012337cabe93871e",
  SPY:  "0x19e09bb805456ada3979a7d1f4b3b96f14aadc33dc41543ab35cd0a0d89c6d62",
  QQQ:  "0x3fa4252848f9f0a1480be62745a4629d9eb1322aebab8a791e344b3b9c1adcf5",
};

export class PriceUnavailableError extends Error {
  constructor(ticker: string, cause?: string) {
    super(`Price unavailable for ${ticker}${cause ? `: ${cause}` : ""}`);
    this.name = "PriceUnavailableError";
  }
}

/** Returns true if we have a Pyth price feed for this ticker. */
export function hasPriceFeed(ticker: string): boolean {
  return ticker.toUpperCase() in PYTH_IDS;
}

interface PythHermesResponse {
  parsed: Array<{
    id: string;
    price: { price: string; expo: number };
  }>;
}

/**
 * Fetch live USD price for a single ticker from Pyth Hermes.
 * Throws PriceUnavailableError if no feed exists or the request fails.
 */
export async function getLivePrice(ticker: string): Promise<number> {
  const upper = ticker.toUpperCase();
  if (!isValidTicker(upper)) throw new PriceUnavailableError(upper, "unknown ticker");

  const feedId = PYTH_IDS[upper];
  if (!feedId) throw new PriceUnavailableError(upper, "no Pyth feed registered");

  const url = `${PYTH_HERMES_URL}/v2/updates/price/latest?ids[]=${feedId}&parsed=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new PriceUnavailableError(upper, `Pyth HTTP ${res.status}`);

  const data = (await res.json()) as PythHermesResponse;
  const parsed = data.parsed?.[0];
  if (!parsed) throw new PriceUnavailableError(upper, "empty Pyth response");

  const price = Number(parsed.price.price) * Math.pow(10, parsed.price.expo);
  if (!isFinite(price) || price <= 0) throw new PriceUnavailableError(upper, "invalid price");
  return price;
}

/**
 * Batch fetch prices for multiple tickers.
 * Returns a map of ticker → USD price. Tickers without feeds are omitted.
 */
export async function getAllPrices(tickers: string[]): Promise<Record<string, number>> {
  const upper = tickers.map(t => t.toUpperCase()).filter(hasPriceFeed);
  if (upper.length === 0) return {};

  const ids = upper.map(t => `ids[]=${PYTH_IDS[t]}`).join("&");
  const url = `${PYTH_HERMES_URL}/v2/updates/price/latest?${ids}&parsed=true`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return {};

    const data = (await res.json()) as PythHermesResponse;
    const result: Record<string, number> = {};

    for (let i = 0; i < upper.length; i++) {
      const parsed = data.parsed?.[i];
      if (!parsed) continue;
      const price = Number(parsed.price.price) * Math.pow(10, parsed.price.expo);
      if (isFinite(price) && price > 0) result[upper[i]!] = price;
    }
    return result;
  } catch {
    return {};
  }
}
