import { useState } from "react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import DAppSidebar from "@/components/layout/DAppSidebar";
import {
  useGetVaultBalance,
  useListTransactions,
  useInitTransfer,
  useFinalizeTransfer,
  getGetVaultBalanceQueryKey,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { ExternalLink, Clock, CheckCircle, XCircle, Send, Loader2, ArrowRight } from "lucide-react";

const EXPLORER = "https://robinhoodchain.blockscout.com/tx";

const TOKENS = [
  { symbol: "USDG", address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168", decimals: 6 },
  { symbol: "WETH", address: "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73", decimals: 18 },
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

type Step = "init" | "finalize";

export default function VaultTransfer() {
  const qc = useQueryClient();
  const { data: vaultBalance, isLoading: balLoading } = useGetVaultBalance();
  const { data: txData, isLoading: txLoading } = useListTransactions({ limit: 20 });
  const { mutateAsync: initTransfer, isPending: initPending } = useInitTransfer();
  const { mutateAsync: finalizeTransfer, isPending: finalizePending } = useFinalizeTransfer();

  const [selectedToken, setSelectedToken] = useState<(typeof TOKENS)[number]>(TOKENS[0]);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [step, setStep] = useState<Step>("init");
  const [initHash, setInitHash] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [result, setResult] = useState<{ txHash: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const transferTxs = (txData ?? []).filter(tx => tx.type === "transfer");
  const availableBalance = vaultBalance?.balances?.find(b => b.symbol === selectedToken.symbol);

  function setMax() {
    if (availableBalance) setAmount(availableBalance.balance);
  }

  function reset() {
    setStep("init");
    setInitHash("");
    setExpiresAt("");
    setAmount("");
    setRecipient("");
    setResult(null);
    setError(null);
  }

  async function handleInit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!amount || !recipient) { setError("Fill in all fields."); return; }
    if (!/^0x[0-9a-fA-F]{40}$/.test(recipient)) { setError("Invalid recipient vault address (must be 0x...)."); return; }
    const rawAmount = toRawAmount(amount, selectedToken.decimals);
    if (rawAmount === "0") { setError("Amount must be greater than 0."); return; }
    try {
      const res = await initTransfer({ data: { token: selectedToken.address, amount: rawAmount, recipient } });
      setInitHash(res.initHash);
      setExpiresAt(res.expiresAt);
      setStep("finalize");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to commit transfer.");
    }
  }

  async function handleFinalize(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await finalizeTransfer({ data: { initHash } });
      setResult({ txHash: res.txHash ?? "" });
      setStep("init");
      await qc.invalidateQueries({ queryKey: getGetVaultBalanceQueryKey() });
      await qc.invalidateQueries({ queryKey: getListTransactionsQueryKey({ limit: 20 }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer finalization failed.");
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <DAppSidebar />
      <main className="md:ml-[185px] mt-14 md:mt-0 flex-1 min-h-screen overflow-y-auto">
        <div className="w-full px-4 md:px-6 py-8 md:py-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>

            <div className="mb-6">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-1">Vault</p>
              <h1 className="text-2xl font-bold text-foreground mb-1">Transfer</h1>
              <p className="text-[13px] text-muted-foreground">Send gitTokens to another GitBranch vault. 2-step commit/reveal, gas-free.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

              {/* Col 1: Balances */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">AVAILABLE TO TRANSFER</p>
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
                            <p className="text-[11px] text-muted-foreground">{b.symbol} on Robinhood Network</p>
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
                    ["Transfer fee", "None"],
                    ["Settlement", "2 steps (~15s)"],
                    ["Gas", "Free"],
                    ["Recipient", "Must have GitBranch vault"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{l}</span>
                      <span className="text-foreground font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Col 2: Transfer form */}
              <div className="space-y-4">

                {/* Step indicator */}
                <div className="flex items-center gap-2 px-1">
                  <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${step === "init" ? "text-primary" : "text-emerald-500"}`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "init" ? "bg-primary text-primary-foreground" : "bg-emerald-500 text-white"}`}>
                      {step === "finalize" ? <CheckCircle size={11} /> : "1"}
                    </span>
                    Commit
                  </div>
                  <ArrowRight size={12} className="text-muted-foreground" />
                  <div className={`flex items-center gap-1.5 text-[11px] font-semibold ${step === "finalize" ? "text-primary" : "text-muted-foreground"}`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "finalize" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border border-border"}`}>
                      2
                    </span>
                    Finalize
                  </div>
                </div>

                {step === "init" ? (
                  <div className="rounded-xl border border-border bg-card overflow-hidden">
                    <div className="px-5 py-3 border-b border-border/60">
                      <p className="text-[11px] font-bold tracking-widest text-muted-foreground">STEP 1 - COMMIT TRANSFER</p>
                    </div>
                    <form onSubmit={handleInit} className="p-5 space-y-4">
                      {/* Token selector */}
                      <div>
                        <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Token</label>
                        <div className="flex gap-2">
                          {TOKENS.map(t => (
                            <button
                              key={t.symbol}
                              type="button"
                              onClick={() => { setSelectedToken(t); setAmount(""); }}
                              className={`flex-1 py-2 rounded-lg border text-[12px] font-semibold transition-colors ${
                                selectedToken.symbol === t.symbol
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border text-muted-foreground hover:border-border/80"
                              }`}
                            >
                              {t.symbol}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Amount */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Amount</label>
                          {availableBalance && (
                            <button type="button" onClick={setMax} className="text-[11px] text-primary hover:underline">
                              MAX {availableBalance.balance} {selectedToken.symbol}
                            </button>
                          )}
                        </div>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          placeholder={`0.00 ${selectedToken.symbol}`}
                          value={amount}
                          onChange={e => setAmount(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-[13px] font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                          required
                        />
                      </div>

                      {/* Recipient vault address */}
                      <div>
                        <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Recipient Vault Address</label>
                        <input
                          type="text"
                          placeholder="0x..."
                          value={recipient}
                          onChange={e => setRecipient(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-[12px] font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/50"
                          required
                        />
                        <p className="text-[11px] text-muted-foreground mt-1">The recipient's GitBranch vault address (not their personal wallet).</p>
                      </div>

                      {error && (
                        <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-[12px] text-red-500">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={initPending}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
                      >
                        {initPending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                        {initPending ? "Committing..." : "Commit Transfer"}
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-card overflow-hidden">
                    <div className="px-5 py-3 border-b border-border/60">
                      <p className="text-[11px] font-bold tracking-widest text-muted-foreground">STEP 2 - FINALIZE TRANSFER</p>
                    </div>
                    <form onSubmit={handleFinalize} className="p-5 space-y-4">
                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 space-y-1.5">
                        <p className="text-[11px] font-semibold text-emerald-700">Commit confirmed</p>
                        <p className="text-[11px] text-muted-foreground font-mono break-all">{initHash}</p>
                        {expiresAt && (
                          <p className="text-[11px] text-muted-foreground">
                            Expires: {new Date(expiresAt).toLocaleTimeString()}
                          </p>
                        )}
                      </div>

                      <p className="text-[12px] text-muted-foreground">
                        The transfer has been committed on-chain. Click below to finalize and send the tokens to the recipient's vault.
                      </p>

                      {error && (
                        <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-[12px] text-red-500">
                          {error}
                        </div>
                      )}

                      {result && (
                        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5 space-y-1">
                          <p className="text-[12px] font-semibold text-emerald-600">Transfer complete</p>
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

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={reset}
                          className="flex-1 py-2.5 rounded-lg border border-border text-[13px] font-semibold text-muted-foreground hover:bg-muted/40 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={finalizePending}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-primary-foreground text-[13px] font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors"
                        >
                          {finalizePending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                          {finalizePending ? "Finalizing..." : "Finalize"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              {/* Col 3: History */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">RECENT TRANSFERS</p>
                  </div>
                  {txLoading ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">Loading...</div>
                  ) : !transferTxs.length ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">No transfers yet.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {transferTxs.map(tx => (
                        <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <StatusIcon status={tx.status} />
                            <div className="min-w-0">
                              <p className="text-[13px] font-medium text-foreground">
                                {tx.amountIn
                                  ? `${parseFloat(tx.amountIn).toLocaleString(undefined, { maximumFractionDigits: 6 })} ${tx.tokenIn ?? ""}`
                                  : "Transfer"}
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
