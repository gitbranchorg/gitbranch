import { useState } from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import DAppSidebar from "@/components/layout/DAppSidebar";
import {
  useGetVaultBalance,
  useListTransactions,
  useSwapTokens,
  getGetVaultBalanceQueryKey,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { ExternalLink, Clock, CheckCircle, XCircle, ArrowLeftRight, Loader2 } from "lucide-react";

const EXPLORER = "https://robinhoodchain.blockscout.com/tx";

const TOKEN_MAP: Record<string, { symbol: string; decimals: number }> = {
  "0x5fc5360d0400a0fd4f2af552add042d716f1d168": { symbol: "USDG", decimals: 6 },
  "0x0bd7d308f8e1639fab988df18a8011f41eacad73": { symbol: "WETH", decimals: 18 },
};

function formatTxAmount(raw: string | null | undefined, tokenAddr: string | null | undefined): string {
  if (!raw) return "";
  const info = TOKEN_MAP[(tokenAddr ?? "").toLowerCase()];
  if (!info) return parseFloat(raw).toLocaleString(undefined, { maximumFractionDigits: 6 });
  const human = Number(BigInt(raw)) / 10 ** info.decimals;
  return `${human.toLocaleString(undefined, { maximumFractionDigits: info.decimals <= 6 ? 2 : 6 })} ${info.symbol}`;
}

const TOKENS = [
  { symbol: "USDG", address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", decimals: 6 },
  { symbol: "WETH", address: "0x4200000000000000000000000000000000000006", decimals: 18 },
] as const;

function toRawAmount(human: string, decimals: number): string {
  const n = parseFloat(human);
  if (isNaN(n) || n <= 0) return "0";
  return BigInt(Math.round(n * 10 ** decimals)).toString();
}

function StatusIcon({ status }: { status: string }) {
  if (status === "confirmed") return <CheckCircle size={13} className="text-emerald-500 flex-shrink-0" />;
  if (status === "failed") return <XCircle size={13} className="text-red-500 flex-shrink-0" />;
  return <Clock size={13} className="text-amber-500 flex-shrink-0 animate-pulse" />;
}

export default function SwapPage() {
  const qc = useQueryClient();
  const { data: vaultBalance, isLoading: balLoading } = useGetVaultBalance();
  const { data: txData, isLoading: txLoading } = useListTransactions({ limit: 20 });
  const { mutateAsync: swap, isPending } = useSwapTokens();

  const [tokenInSymbol, setTokenInSymbol] = useState<"USDG" | "WETH">("USDG");
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState<{ txHash: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const swapTxs = (txData ?? []).filter(tx => tx.type === "swap");

  const tokenIn = TOKENS.find(t => t.symbol === tokenInSymbol)!;
  const tokenOut = TOKENS.find(t => t.symbol !== tokenInSymbol)!;

  const availableBalance = vaultBalance?.balances?.find(b => b.symbol === tokenIn.symbol);

  function flipTokens() {
    setTokenInSymbol(prev => prev === "USDG" ? "WETH" : "USDG");
    setAmount("");
  }

  function setMax() {
    if (availableBalance) setAmount(availableBalance.balance);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    const rawAmount = toRawAmount(amount, tokenIn.decimals);
    if (rawAmount === "0") { setError("Amount must be greater than 0."); return; }
    try {
      const res = await swap({
        data: {
          tokenIn: tokenIn.address,
          tokenOut: tokenOut.address,
          amountIn: rawAmount,
          slippageBps: 50,
        },
      });
      setResult({ txHash: res.txHash ?? "" });
      setAmount("");
      await qc.invalidateQueries({ queryKey: getGetVaultBalanceQueryKey() });
      await qc.invalidateQueries({ queryKey: getListTransactionsQueryKey({ limit: 20 }) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Swap failed.";
      setError(msg);
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <DAppSidebar />
      <main className="md:ml-[185px] mt-14 md:mt-0 flex-1 min-h-screen overflow-y-auto">
        <div className="w-full px-4 md:px-6 py-8 md:py-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>

            <div className="mb-6">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-1">Trade</p>
              <h1 className="text-2xl font-bold text-foreground mb-1">gitSwap</h1>
              <p className="text-[13px] text-muted-foreground">Swap between gitTokens inside your vault on Robinhood Network.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

              {/* Col 1: Balances */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">VAULT BALANCES</p>
                  </div>
                  {balLoading ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">Loading...</div>
                  ) : !vaultBalance?.balances?.length ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">No assets in vault.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {vaultBalance.balances.map(b => (
                        <div key={b.symbol} className="px-5 py-3.5 flex items-center justify-between">
                          <div>
                            <p className="text-[13px] font-semibold text-foreground">git{b.symbol}</p>
                            <p className="text-[11px] text-muted-foreground">swappable on Robinhood Network</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[13px] font-semibold text-foreground font-mono">
                              {parseFloat(b.balance).toLocaleString(undefined, { maximumFractionDigits: 6 })}
                            </p>
                            <p className="text-[11px] text-muted-foreground">${parseFloat(b.usdValue || "0").toFixed(2)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                  {[
                    ["Swap fee", "0.30%"],
                    ["LP fee", "0.05%"],
                    ["Gas", "Free"],
                    ["Router", "Uniswap v3"],
                    ["Slippage", "0.50%"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{l}</span>
                      <span className="text-foreground font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Col 2: Swap form */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">SWAP</p>
                  </div>
                  <form onSubmit={handleSubmit} className="p-5 space-y-4">

                    {/* From token + amount */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">From</label>
                        {availableBalance && (
                          <button type="button" onClick={setMax} className="text-[11px] text-primary hover:underline">
                            MAX {availableBalance.balance} {tokenIn.symbol}
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-border bg-muted/30 text-[13px] font-semibold text-foreground min-w-[90px] justify-center">
                          git{tokenIn.symbol}
                        </div>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          placeholder="0.00"
                          value={amount}
                          onChange={e => setAmount(e.target.value)}
                          className="flex-1 px-3 py-2.5 rounded-lg border border-border bg-background text-[13px] font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                          required
                        />
                      </div>
                    </div>

                    {/* Flip button */}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={flipTokens}
                        className="p-2 rounded-full border border-border bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                      >
                        <ArrowLeftRight size={14} />
                      </button>
                    </div>

                    {/* To token */}
                    <div>
                      <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">To</label>
                      <div className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-border bg-muted/20 text-[13px] font-semibold text-muted-foreground">
                        git{tokenOut.symbol}
                        <span className="ml-auto text-[11px] font-normal text-muted-foreground/70">estimated output</span>
                      </div>
                    </div>

                    {error && (
                      <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-[12px] text-red-500">
                        {error}
                      </div>
                    )}

                    {result && (
                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 space-y-1">
                        <p className="text-[12px] font-semibold text-emerald-600">Swap submitted</p>
                        <a
                          href={`${EXPLORER}/${result.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[11px] text-emerald-600 hover:underline font-mono"
                        >
                          {result.txHash.slice(0, 20)}...
                          <ExternalLink size={10} />
                        </a>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isPending}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
                    >
                      {isPending ? <Loader2 size={14} className="animate-spin" /> : <ArrowLeftRight size={14} />}
                      {isPending ? "Swapping..." : `Swap ${tokenIn.symbol} to ${tokenOut.symbol}`}
                    </button>
                  </form>
                </div>
              </div>

              {/* Col 3: History */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">RECENT SWAPS</p>
                  </div>
                  {txLoading ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">Loading...</div>
                  ) : !swapTxs.length ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">No swaps yet.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {swapTxs.map(tx => (
                        <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <StatusIcon status={tx.status} />
                            <div className="min-w-0">
                              <p className="text-[13px] font-medium text-foreground">
                                {tx.amountIn && tx.amountOut
                                  ? `${formatTxAmount(tx.amountIn, tx.tokenIn)} -> ${formatTxAmount(tx.amountOut, tx.tokenOut)}`
                                  : "Swap"}
                              </p>
                              <p className="text-[11px] text-muted-foreground">{new Date(tx.createdAt).toLocaleString()}</p>
                            </div>
                          </div>
                          {tx.txHash && (
                            <a href={`${EXPLORER}/${tx.txHash}`} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-[11px] text-primary hover:underline flex-shrink-0">
                              <span className="font-mono">{tx.txHash.slice(0, 8)}...</span>
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
