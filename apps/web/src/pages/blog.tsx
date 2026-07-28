import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ChevronRight, Calendar } from "lucide-react";
import PageWrapper from "@/components/layout/PageWrapper";

const ARTICLES = [
  {
    slug: "recap2",
    date: "June 21, 2026",
    tags: ["Phase 1", "Protocol", "Security"],
    title: "Month 2 Recap: B20 gitStock, Security Proof, and Binance Web3 Wallet",
    excerpt:
      "Base Beryl B20 integration live on Sepolia. 548 RWA stocks via Pyth oracle. Soul-bound security proven under a live attack surface. GITBANK indexed on Binance Web3 Wallet. MCP expanded to 9 AI assistants.",
    isNew: true,
  },
  {
    slug: "roadmap",
    date: "May 20, 2026",
    tags: ["Roadmap", "Protocol"],
    title: "GitBranch Roadmap: 7 Phases to Financial OS for Open Source",
    excerpt:
      "Phase 1 is live. Phases 2 through 7 take GitBranch from a vault and bounty tool to a full financial OS for GitHub teams: DeFi yield, gitNeo neobank card, advanced trading, token economy, privacy, and on-chain reputation.",
    isNew: false,
  },
  {
    slug: "recap1",
    date: "May 19, 2026",
    tags: ["Phase 1", "Product"],
    title: "Week 1 Recap: GitBranch Goes Live on Robinhood Network",
    excerpt:
      "Vaults deployed, first transactions executed on Robinhood Network. The gitSwap fix shipped same day. Relayer model proven under real load: deployer pays all gas, users pay zero ETH. MCP server live for AI agents.",
    isNew: false,
  },
];

const TAG_COLORS: Record<string, string> = {
  "Phase 1":  "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
  "Protocol": "text-primary bg-primary/10 border-primary/20",
  "Product":  "text-primary bg-primary/10 border-primary/20",
  "Security": "text-amber-500 bg-amber-500/10 border-amber-500/30",
  "Roadmap":  "text-muted-foreground bg-muted border-border/50",
};

function Tag({ label }: { label: string }) {
  const cls = TAG_COLORS[label] ?? "text-muted-foreground bg-muted border-border/50";
  return (
    <span className={`text-[10px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${cls}`}>
      {label}
    </span>
  );
}

export default function BlogPage() {
  const [, navigate] = useLocation();

  return (
    <PageWrapper>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>

        <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-1">Updates</p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">GitBranch Blog</h1>
        <p className="text-[14px] text-muted-foreground leading-relaxed mb-10 max-w-[560px]">
          Technical recaps, protocol updates, and roadmap progress from the core team.
        </p>

        <div className="flex flex-col gap-5">
          {ARTICLES.map((article, i) => (
            <motion.article
              key={article.slug}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.07 }}
              onClick={() => navigate(`/blog/${article.slug}`)}
              className="group border border-border bg-card rounded-xl p-6 cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all"
            >
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {article.isNew && (
                  <span className="text-[9px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                    NEW
                  </span>
                )}
                {article.tags.map(t => <Tag key={t} label={t} />)}
                <span className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground ml-auto">
                  <Calendar size={10} />
                  {article.date}
                </span>
              </div>

              <h2 className="text-[17px] font-bold text-foreground mb-2 leading-snug group-hover:text-primary transition-colors">
                {article.title}
              </h2>
              <p className="text-[13px] text-muted-foreground leading-relaxed mb-4 max-w-[700px]">
                {article.excerpt}
              </p>

              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-primary">
                Read article
                <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </div>
            </motion.article>
          ))}
        </div>

      </motion.div>
    </PageWrapper>
  );
}
