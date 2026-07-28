import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useSearch } from "wouter";
import { Copy, Check, Loader2, CheckCircle2, Clock, ExternalLink, Twitter } from "lucide-react";

interface VaultStatus {
  vaultAddress: string;
  network: string;
  explorerTx: string;
  pending: {
    token: string;
    amount: string | null;
    expiresAt: string;
    tweetId: string | null;
  } | null;
  completed: {
    txHash: string;
    amount: string | null;
    status: string;
  } | null;
}

interface LogEntry {
  ts: string;
  msg: string;
  kind: "info" | "ok" | "warn";
}

function timestamp() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="ml-2 p-1.5 rounded-md text-muted-foreground hover:text-white hover:bg-muted transition-colors"
      title="Copy address"
    >
      {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
    </button>
  );
}

function AddressDisplay({ address }: { address: string }) {
  const short = `${address.slice(0, 10)}...${address.slice(-8)}`;
  return (
    <div className="flex items-center gap-1">
      <span className="font-mono text-sm text-foreground break-all hidden sm:block">{address}</span>
      <span className="font-mono text-sm text-foreground sm:hidden">{short}</span>
      <CopyButton text={address} />
    </div>
  );
}

function ActivityLog({ entries }: { entries: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [entries]);

  if (entries.length === 0) return null;

  return (
    <div
      ref={ref}
      className="w-full rounded-xl bg-muted border border-border p-3 max-h-36 overflow-y-auto text-left"
    >
      {entries.map((e, i) => (
        <div key={i} className="flex gap-2 text-xs leading-5">
          <span className="text-muted-foreground/70 shrink-0 font-mono">{e.ts}</span>
          <span
            className={
              e.kind === "ok"
                ? "text-green-600"
                : e.kind === "warn"
                ? "text-yellow-400"
                : "text-muted-foreground"
            }
          >
            {e.msg}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function DepositTracker() {
  const { xUserId } = useParams<{ xUserId: string }>();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const tweetId = params.get("tweet");

  const [status, setStatus] = useState<VaultStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [wasShielded, setWasShielded] = useState(false);
  const [shieldedTxHash, setShieldedTxHash] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const pollCountRef = useRef(0);

  const addLog = useCallback((msg: string, kind: LogEntry["kind"] = "info") => {
    setLogs((prev) => {
      const next = [...prev, { ts: timestamp(), msg, kind }];
      return next.length > 20 ? next.slice(-20) : next;
    });
  }, []);

  const poll = useCallback(async () => {
    pollCountRef.current += 1;
    const n = pollCountRef.current;
    if (n > 1) addLog("Checking vault status...");
    try {
      const res = await fetch(`/api/v/${xUserId}`);
      setLastChecked(timestamp());
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        setError(data.error ?? "Vault not found.");
        setLoading(false);
        addLog("Error: " + (data.error ?? "Vault not found"), "warn");
        return;
      }
      const data = await res.json() as VaultStatus;
      setStatus(data);
      setLoading(false);

      if (data.completed && !wasShielded) {
        setWasShielded(true);
        setShieldedTxHash(data.completed.txHash);
        addLog(`Shield confirmed! Tx: ...${data.completed.txHash.slice(-8)}`, "ok");
      } else if (data.pending && n > 1) {
        addLog(`Waiting. No balance detected yet.`);
      } else if (!data.pending && !data.completed && n > 1) {
        addLog("No active deposit session found", "warn");
      }
    } catch {
      setLastChecked(timestamp());
      setLoading(false);
      addLog("Could not reach GitBranch server", "warn");
      setError("Could not reach GitBranch server.");
    }
  }, [xUserId, wasShielded, addLog]);

  useEffect(() => {
    addLog("Deposit tracker started");
    poll();
    const interval = setInterval(poll, 5_000);
    return () => clearInterval(interval);
  }, [poll, addLog]);

  const tweetUrl = tweetId ? `https://x.com/i/web/status/${tweetId}` : null;
  const isShielded = wasShielded || (status?.completed != null && status.pending == null);
  const txHash = shieldedTxHash ?? status?.completed?.txHash ?? null;
  const explorerTx = status?.explorerTx ?? "https://robinhoodchain.blockscout.com/tx";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" aria-hidden>
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">GitBranch</p>
            <h1 className="text-lg font-semibold leading-tight">Deposit Tracker</h1>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">

          {loading && (
            <div className="p-10 flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 size={28} className="animate-spin" />
              <p className="text-sm">Loading vault info...</p>
            </div>
          )}

          {!loading && error && (
            <div className="p-10 text-center">
              <p className="text-destructive text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && status && (
            <>
              {/* Vault address row */}
              <div className="px-6 py-4 border-b border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Your Vault on Base</p>
                <AddressDisplay address={status.vaultAddress} />
              </div>

              {/* Network */}
              <div className="px-6 py-3 border-b border-border flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Network</span>
                <span className="text-xs font-mono text-foreground">{status.network}</span>
              </div>

              {/* Status section */}
              {isShielded ? (
                /* SUCCESS */
                <div className="px-6 py-8 flex flex-col items-center text-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center">
                    <CheckCircle2 size={32} className="text-green-600" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-green-600">Deposit Confirmed</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Your tokens are now shielded in your vault.
                    </p>
                  </div>

                  {txHash && (
                    <a
                      href={`${explorerTx}/${txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors font-mono"
                    >
                      <ExternalLink size={12} />
                      {txHash.slice(0, 12)}...{txHash.slice(-8)}
                    </a>
                  )}

                  <ActivityLog entries={logs} />

                  <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
                    {tweetUrl && (
                      <a
                        href={tweetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-muted hover:bg-muted text-sm font-medium transition-colors"
                      >
                        <Twitter size={15} />
                        Back to X
                      </a>
                    )}
                    <a
                      href="https://gitbranch.org"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-sm font-medium transition-colors"
                    >
                      Go to GitBranch
                    </a>
                  </div>
                </div>
              ) : status.pending ? (
                /* PENDING */
                <div className="px-6 py-8 flex flex-col items-center text-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <Clock size={28} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-white">Waiting for your deposit</p>
                    {status.pending.amount ? (
                      <p className="text-2xl font-bold text-primary mt-1">
                        {status.pending.amount} {status.pending.token}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">
                        Send any amount of {status.pending.token}
                      </p>
                    )}
                  </div>

                  <div className="w-full rounded-xl bg-muted p-4 text-left">
                    <p className="text-xs text-muted-foreground mb-1">Send to your vault address above</p>
                    <p className="text-xs text-muted-foreground">
                      Once received, GitBranch auto-shields within 30 seconds.
                      No action needed on your end.
                    </p>
                  </div>

                  {/* Activity Log */}
                  <ActivityLog entries={logs} />

                  {/* Live poll indicator */}
                  <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Loader2 size={11} className="animate-spin" />
                      <span>Checking every 5s</span>
                    </div>
                    {lastChecked && (
                      <span className="font-mono">Last: {lastChecked}</span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground/70">
                    Expires {new Date(status.pending.expiresAt).toLocaleString()}
                  </p>
                </div>
              ) : (
                /* NO PENDING */
                <div className="px-6 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    No active deposit session found.
                  </p>
                  <p className="text-xs text-muted-foreground/70 mt-2">
                    Tweet <span className="font-mono text-muted-foreground">@gitbranchbot deposit 10 USDG</span> to start one.
                  </p>
                  <ActivityLog entries={logs} />
                </div>
              )}
            </>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground/70 mt-6">
          GitBranch &mdash; Soul-bound vaults on Robinhood Network
        </p>
      </div>
    </div>
  );
}
