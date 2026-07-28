/**
 * Uniswap V3 swap quote + calldata builder for Robinhood Chain (chainId 4663).
 *
 * RH chain ships Uniswap V3 at non-canonical addresses (different from Ethereum mainnet):
 *   SwapRouter02: 0xCaf681a66D020601342297493863E78C959E5cb2
 *   QuoterV2:     0x33e885ed0ec9bf04ecfb19341582aadcb4c8a9e7
 *   Factory:      0x1f7d7550B1b028f7571E69A784071F0205FD2EfA
 *
 * All stock tokens (NVDA, TSLA, AAPL …) have on-chain Uniswap V3 pools here.
 * 0x blocks them at API level for legal reasons — calling the DEX directly bypasses that.
 *
 * The vault gitSwap() needs:
 *   dexRouter  → SwapRouter02 (vault will IERC20.approve this, then call it)
 *   routerData → exactInputSingle calldata
 */

import { createPublicClient, http, encodeFunctionData, parseAbi } from "viem";

// ── RH chain constants ─────────────────────────────────────────────────────

const RH_CHAIN_ID = 4663;

export const SWAP_ROUTER_02 =
  "0xCaf681a66D020601342297493863E78C959E5cb2" as const satisfies `0x${string}`;

const QUOTER_V2 =
  "0x33e885ed0ec9bf04ecfb19341582aadcb4c8a9e7" as const satisfies `0x${string}`;

/** Fee tiers to probe, in priority order (tighter spread first). */
const FEE_TIERS = [500, 3000, 100, 10_000] as const;

const DEFAULT_SLIPPAGE_BPS = 50; // 0.5 %

// ── ABIs ───────────────────────────────────────────────────────────────────

const QUOTER_ABI = parseAbi([
  "function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)",
]);

// SwapRouter02 exactInputSingle — no `deadline` field (unlike SwapRouter v1)
const ROUTER_ABI = parseAbi([
  "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut)",
]);

// ── Public types ───────────────────────────────────────────────────────────

export interface SwapQuoteParams {
  /** ERC-20 address of the token being sold */
  sellToken: string;
  /** ERC-20 address of the token being bought */
  buyToken: string;
  /** Sell amount in the token's base units (e.g. wei for 18-decimal tokens) */
  sellAmount: bigint;
  /** Vault address — used as the swap `recipient` so tokens land directly in the vault */
  taker: string;
  /** Slippage tolerance in bps. Default 50 = 0.5 % */
  slippageBps?: number;
}

export interface SwapQuoteResult {
  /** SwapRouter02 — pass as `dexRouter` to gitSwap; vault approves + calls this */
  routerAddress: `0x${string}`;
  /** exactInputSingle calldata — pass as `routerData` to gitSwap */
  routerData: `0x${string}`;
  /** Slippage-adjusted minimum output (amountOutMinimum embedded in routerData too) */
  minBuyAmount: bigint;
  /** Expected output before slippage */
  buyAmount: bigint;
  /** Uniswap V3 fee tier that gave the best quote */
  feeTier: number;
}

// ── Main quote function ────────────────────────────────────────────────────

/**
 * Get a Uniswap V3 quote and build SwapRouter02 calldata for Robinhood Chain.
 *
 * Probes all fee tiers in parallel and picks the one with the highest output.
 * Throws `SwapQuoteError` if no pool exists / has liquidity for this pair.
 */
export async function getSwapQuote(params: SwapQuoteParams): Promise<SwapQuoteResult> {
  const rpcUrl = process.env["ROBINHOOD_RPC_URL"];
  if (!rpcUrl) throw new SwapQuoteError("ROBINHOOD_RPC_URL not set");

  const slippageBps = params.slippageBps ?? DEFAULT_SLIPPAGE_BPS;

  const client = createPublicClient({
    transport: http(rpcUrl),
    chain: {
      id: RH_CHAIN_ID,
      name: "Robinhood Chain",
      nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
      rpcUrls: { default: { http: [rpcUrl] } },
    },
  });

  // Quote all fee tiers in parallel
  const quotes = await Promise.all(
    FEE_TIERS.map(async (fee) => {
      try {
        const { result } = await client.simulateContract({
          address: QUOTER_V2,
          abi: QUOTER_ABI,
          functionName: "quoteExactInputSingle",
          args: [
            {
              tokenIn:           params.sellToken as `0x${string}`,
              tokenOut:          params.buyToken  as `0x${string}`,
              amountIn:          params.sellAmount,
              fee,
              sqrtPriceLimitX96: 0n,
            },
          ],
        });
        return { fee, amountOut: result[0] };
      } catch {
        return null;
      }
    }),
  );

  // Pick the fee tier with the best output
  const best = quotes
    .filter((q): q is { fee: number; amountOut: bigint } => q !== null && q.amountOut > 0n)
    .sort((a, b) => (a.amountOut > b.amountOut ? -1 : 1))[0];

  if (!best) {
    throw new SwapQuoteError(
      `No Uniswap V3 pool found for ${params.sellToken} → ${params.buyToken} on RH chain ` +
        `(chainId ${RH_CHAIN_ID}). Tried fee tiers: ${FEE_TIERS.join(", ")}`,
    );
  }

  const { fee: feeTier, amountOut: buyAmount } = best;
  const minBuyAmount = buyAmount - (buyAmount * BigInt(slippageBps)) / 10_000n;

  // Build exactInputSingle calldata — recipient = taker (vault) so tokens land there directly
  const routerData = encodeFunctionData({
    abi: ROUTER_ABI,
    functionName: "exactInputSingle",
    args: [
      {
        tokenIn:           params.sellToken  as `0x${string}`,
        tokenOut:          params.buyToken   as `0x${string}`,
        fee:               feeTier,
        recipient:         params.taker      as `0x${string}`,
        amountIn:          params.sellAmount,
        amountOutMinimum:  minBuyAmount,
        sqrtPriceLimitX96: 0n,
      },
    ],
  });

  return {
    routerAddress: SWAP_ROUTER_02,
    routerData,
    minBuyAmount,
    buyAmount,
    feeTier,
  };
}

// ── Error type ─────────────────────────────────────────────────────────────

export class SwapQuoteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SwapQuoteError";
  }
}
