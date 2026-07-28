import { useState } from "react";
import { motion } from "framer-motion";
import DAppSidebar from "@/components/layout/DAppSidebar";
import { useGetMe, useGetVaultBalance, useListTransactions } from "@workspace/api-client-react";
import { Copy, Check, ExternalLink, Clock, CheckCircle, XCircle } from "lucide-react";

const EXPLORER = "https://robinhoodchain.blockscout.com/tx";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
      {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
    </button>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "confirmed") return <CheckCircle size={13} className="text-emerald-500 flex-shrink-0" />;
  if (status === "failed") return <XCircle size={13} className="text-red-500 flex-shrink-0" />;
  return <Clock size={13} className="text-amber-500 flex-shrink-0 animate-pulse" />;
}

export default function VaultLock() {
  const { data: me } = useGetMe();
  const { data: vaultBalance, isLoading: balLoading } = useGetVaultBalance();
  const { data: txData, isLoading: txLoading } = useListTransactions({ limit: 20 });

  const lockTxs = (txData ?? []).filter(tx => tx.type === "lock");
  const ownerAddress = me?.ownerAddress ?? null;

  return (
    <div className="flex min-h-screen bg-background">
      <DAppSidebar />
      <main className="md:ml-[185px] mt-14 md:mt-0 flex-1 min-h-screen overflow-y-auto">
        <div className="w-full px-4 md:px-6 py-8 md:py-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>

            <div className="mb-6">
              <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-1">Vault</p>
              <h1 className="text-2xl font-bold text-foreground mb-1">gitShield</h1>
              <p className="text-[13px] text-muted-foreground">Deposit ERC-20 assets into your vault. Mention the bot in any connected repo.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

              {/* Col 1: Balance */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">LOCKED BALANCES</p>
                  </div>
                  {balLoading ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">Loading...</div>
                  ) : !vaultBalance?.balances?.length ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">No assets locked yet.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {vaultBalance.balances.map(b => (
                        <div key={b.symbol} className="px-5 py-3.5 flex items-center justify-between">
                          <div>
                            <p className="text-[13px] font-semibold text-foreground">git{b.symbol}</p>
                            <p className="text-[11px] text-muted-foreground">backed by {b.symbol}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[13px] font-semibold text-foreground font-mono">{parseFloat(b.balance).toLocaleString(undefined, { maximumFractionDigits: 6 })}</p>
                            {b.usdValue !== "0" && <p className="text-[11px] text-muted-foreground">${parseFloat(b.usdValue).toFixed(2)}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {ownerAddress && (
                  <div className="rounded-xl border border-border bg-card overflow-hidden">
                    <div className="px-5 py-3 border-b border-border/60">
                      <p className="text-[11px] font-bold tracking-widest text-muted-foreground">DEPOSIT TARGET</p>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start gap-2">
                        <code className="text-[11px] font-mono text-foreground break-all flex-1">{ownerAddress}</code>
                        <CopyButton text={ownerAddress} />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-2">Send USDG or WETH to this address on Robinhood Network. Auto-locks within 30 seconds.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Col 2: How */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">HOW TO DEPOSIT</p>
                  </div>
                  <div className="p-4 space-y-3">
                    <p className="text-[13px] text-muted-foreground">Post a comment in any connected GitHub issue or PR:</p>
                    {["@gitbranchbot deposit 50 USDG", "@gitbranchbot deposit 0.02 WETH"].map(cmd => (
                      <div key={cmd} className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-muted/50 border border-border">
                        <code className="text-[12px] text-foreground font-mono">{cmd}</code>
                        <CopyButton text={cmd} />
                      </div>
                    ))}
                    <p className="text-[12px] text-muted-foreground leading-relaxed">
                      The bot will reply with your deposit address. Send tokens there and they lock automatically within 30 seconds. Gas is covered by GitBranch.
                    </p>
                    <div className="rounded-lg bg-muted/40 border border-border/60 px-3 py-2.5 space-y-1">
                      {[
                        ["Lock fee", "0.10%"],
                        ["Auto-lock delay", "~30 seconds"],
                        ["Gas", "Free"],
                        ["Supported tokens", "USDG, WETH"],
                      ].map(([l, v]) => (
                        <div key={l} className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">{l}</span>
                          <span className="text-foreground font-medium">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Col 3: History */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-5 py-3 border-b border-border/60">
                    <p className="text-[11px] font-bold tracking-widest text-muted-foreground">RECENT DEPOSITS</p>
                  </div>
                  {txLoading ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">Loading...</div>
                  ) : !lockTxs.length ? (
                    <div className="p-6 text-center text-[13px] text-muted-foreground">No deposits yet.</div>
                  ) : (
                    <div className="divide-y divide-border">
                      {lockTxs.map(tx => (
                        <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <StatusIcon status={tx.status} />
                            <div className="min-w-0">
                              <p className="text-[13px] font-medium text-foreground">
                                {tx.amountIn ? `${parseFloat(tx.amountIn).toLocaleString(undefined, { maximumFractionDigits: 6 })} ${tx.tokenIn ?? ""}` : "Lock"}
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
