import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft, CheckCircle2, Clock, Circle } from "lucide-react";
import PageWrapper from "@/components/layout/PageWrapper";

const PHASES = [
  {
    num: "01",
    title: "Vault + IssueOps",
    status: "live",
    date: "May 2026",
    color: "emerald",
    features: [
      "GitVault soul-bound vault on Robinhood Network",
      "gitShield (deposit), gitUnshield (withdraw)",
      "gitSwap via Uniswap v3 with fee alignment",
      "gitSend 2-step transfer (hash commit + signature)",
      "GitBounty: assign and auto-payout on PR merge",
      "GitHub bot (@gitbank mention in Issues and PRs)",
      "Claude Haiku NLP for command parsing",
      "MCP server at /api/mcp (9 AI assistants)",
      "x402 HTTP 402 payment protocol",
      "Gasless relayer (deployer pays all gas)",
      "Clanker token launch integration",
      "Base MCP plugin",
    ],
  },
  {
    num: "02",
    title: "DeFi Yield",
    status: "planned",
    date: "Q3 2026",
    color: "blue",
    features: [
      "Morpho Blue lending yield",
      "Moonwell lending pools",
      "Aave V3 and Compound V3 integration",
      "cbETH liquid staking",
      "Pendle yield tokenization",
      "EigenLayer restaking",
      "Auto-compound bounty pools",
      "@gitbank deposit yield command",
    ],
  },
  {
    num: "03",
    title: "gitNeo Neobank",
    status: "planned",
    date: "Q4 2026",
    color: "violet",
    features: [
      "@gitbank/sdk on npm",
      "gitNeo virtual Mastercard card",
      "USDG spend at any merchant",
      "GitHub contribution history as credit score",
      "Card issuance via @gitbank card command",
      "Real-time spending in GitHub notifications",
    ],
  },
  {
    num: "04",
    title: "Advanced Trading",
    status: "planned",
    date: "Q1 2027",
    color: "orange",
    features: [
      "Synthetix V3 perpetual futures",
      "Lyra options protocol",
      "Limit order commands",
      "DCA (dollar-cost average) scheduler",
      "Stop-loss triggers",
      "@gitbank buy NVDA perp 10x syntax",
    ],
  },
  {
    num: "05",
    title: "Token Economy",
    status: "planned",
    date: "Q2 2027",
    color: "amber",
    features: [
      "GITBANK governance token",
      "Staking tiers with fee discounts",
      "Ondo USDY yield-bearing stablecoin",
      "Backed bCSPX tokenized S&P 500",
      "Contributor rewards auto-distributed on PR merge",
      "Token-gated bounty tiers",
    ],
  },
  {
    num: "06",
    title: "Privacy + Multi-sig",
    status: "planned",
    date: "Q3 2027",
    color: "rose",
    features: [
      "Railgun private transfer integration",
      "GitHub Org multi-sig vaults",
      "N-of-M maintainer approval for treasury moves",
      "Private bounty pools",
      "Org-level spending limits and approval workflows",
    ],
  },
  {
    num: "07",
    title: "Financial OS",
    status: "planned",
    date: "Q4 2027",
    color: "sky",
    features: [
      "GitScore on-chain reputation system",
      "GitHub commit history as credit profile",
      "Chainlink CCIP cross-chain vaults",
      "Full cross-chain asset management",
      "Open source financial OS for GitHub teams",
      "Developer-native credit and lending markets",
    ],
  },
];

const COLOR_MAP: Record<string, { badge: string; border: string; num: string }> = {
  emerald: { badge: "bg-emerald-500/10 text-emerald-500 border-emerald-500/30", border: "border-emerald-500/40", num: "text-emerald-500" },
  blue:    { badge: "bg-blue-500/10 text-blue-500 border-blue-500/30",     border: "border-blue-500/30",    num: "text-blue-500" },
  violet:  { badge: "bg-violet-500/10 text-violet-500 border-violet-500/30", border: "border-violet-500/30", num: "text-violet-500" },
  orange:  { badge: "bg-orange-500/10 text-orange-500 border-orange-500/30", border: "border-orange-500/30", num: "text-orange-500" },
  amber:   { badge: "bg-amber-500/10 text-amber-500 border-amber-500/30",   border: "border-amber-500/30",   num: "text-amber-500" },
  rose:    { badge: "bg-rose-500/10 text-rose-500 border-rose-500/30",     border: "border-rose-500/30",    num: "text-rose-500" },
  sky:     { badge: "bg-sky-500/10 text-sky-500 border-sky-500/30",       border: "border-sky-500/30",     num: "text-sky-500" },
};

function PixelGrid({ rows = 5, cols = 30, seed = 11 }: { rows?: number; cols?: number; seed?: number }) {
  const cells = Array.from({ length: rows * cols }, (_, i) => {
    const v = Math.sin(i * seed * 127.1 + 311.7) * 43758.5;
    return v - Math.floor(v);
  });
  return (
    <div className="flex flex-col gap-[3px]">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-[3px]">
          {Array.from({ length: cols }, (_, c) => {
            const n = cells[r * cols + c];
            const opacity = n > 0.72 ? 0.5 : n > 0.42 ? 0.18 : 0.05;
            return <div key={c} className="w-[5px] h-[5px] rounded-sm bg-primary" style={{ opacity }} />;
          })}
        </div>
      ))}
    </div>
  );
}

export default function BlogRoadmapPage() {
  const [, navigate] = useLocation();

  return (
    <PageWrapper>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>

        <button
          onClick={() => navigate("/blog")}
          className="flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft size={13} /> All articles
        </button>

        <div className="mb-10">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {["Roadmap", "Protocol"].map(t => (
              <span key={t} className={`text-[10px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${
                t === "Roadmap" ? "text-muted-foreground bg-muted border-border/50" : "text-primary bg-primary/10 border-primary/20"
              }`}>{t}</span>
            ))}
            <span className="text-[11px] font-mono text-muted-foreground ml-1">May 20, 2026</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 leading-tight max-w-[760px]">
            GitBranch Roadmap: 7 Phases to Financial OS for Open Source
          </h1>
          <p className="text-[15px] text-muted-foreground leading-relaxed max-w-[680px]">
            Phase 1 is live. Phases 2 through 7 take GitBranch from a vault and bounty tool to a full financial OS for GitHub teams.
          </p>
        </div>

        {/* Pixel banner */}
        <div className="rounded-2xl border border-border bg-muted/30 px-8 py-6 mb-12 overflow-hidden flex items-center justify-center">
          <PixelGrid rows={6} cols={44} seed={11} />
        </div>

        {/* Status legend */}
        <div className="flex items-center gap-6 mb-8 flex-wrap">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-500" />
            <span className="text-[12px] text-muted-foreground">Live</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-muted-foreground" />
            <span className="text-[12px] text-muted-foreground">Planned</span>
          </div>
          <div className="flex items-center gap-2">
            <Circle size={14} className="text-muted-foreground/40" />
            <span className="text-[12px] text-muted-foreground">Future</span>
          </div>
        </div>

        {/* Phase cards */}
        <div className="flex flex-col gap-5">
          {PHASES.map((phase, i) => {
            const c = COLOR_MAP[phase.color];
            return (
              <motion.div
                key={phase.num}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
                className={`border rounded-xl overflow-hidden bg-card ${c.border}`}
              >
                {/* Phase header */}
                <div className="px-6 py-4 border-b border-border/50 flex flex-wrap items-center gap-3">
                  <span className={`text-3xl font-black font-mono ${c.num} opacity-60`}>{phase.num}</span>
                  <div className="flex-1">
                    <h3 className="text-[16px] font-bold text-foreground">{phase.title}</h3>
                    <p className="text-[11px] font-mono text-muted-foreground">{phase.date}</p>
                  </div>
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${c.badge} flex items-center gap-1.5`}>
                    {phase.status === "live"
                      ? <><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />LIVE</>
                      : <><Clock size={10} />PLANNED</>
                    }
                  </span>
                </div>

                {/* Features */}
                <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  {phase.features.map(f => (
                    <div key={f} className="flex items-start gap-2">
                      {phase.status === "live"
                        ? <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                        : <div className="w-3.5 h-3.5 rounded-full border border-border shrink-0 mt-0.5" />
                      }
                      <span className="text-[12px] text-muted-foreground leading-relaxed">{f}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-10 border border-border bg-card rounded-xl p-5 text-center">
          <p className="text-[14px] text-muted-foreground mb-2">
            Phase 1 is fully live on Robinhood Network. All subsequent phases are scoped and sequenced.
          </p>
          <p className="text-[12px] font-mono text-muted-foreground/60">
            gitbranch.org/roadmap for the always-updated version
          </p>
        </div>

      </motion.div>
    </PageWrapper>
  );
}
