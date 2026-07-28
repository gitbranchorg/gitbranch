import { motion } from "framer-motion";
import PageWrapper from "@/components/layout/PageWrapper";
import DotGrid, { type PatternFn } from "@/components/DotGrid";

const netPattern: PatternFn = (c, r, cols, rows) => {
  const nodes = [
    { x: cols * 0.12, y: rows * 0.5 },
    { x: cols * 0.38, y: rows * 0.2 },
    { x: cols * 0.62, y: rows * 0.2 },
    { x: cols * 0.88, y: rows * 0.5 },
    { x: cols * 0.5,  y: rows * 0.8 },
  ];
  for (const n of nodes) {
    const d = Math.sqrt((c - n.x) ** 2 + (r - n.y) ** 2);
    if (d < 2)   return 3;
    if (d < 4.5) return 2;
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const len = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
      if (len > cols * 0.55) continue;
      const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len;
      const t = (c - a.x) * dx + (r - a.y) * dy;
      if (t < 5 || t > len - 5) continue;
      const px = a.x + t * dx, py = a.y + t * dy;
      if (Math.sqrt((c - px) ** 2 + (r - py) ** 2) < 0.7) return 1;
    }
  }
  return 0;
};

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

const principles = [
  { num: "01", title: "Accountable",    desc: "Founders are public. No anon team." },
  { num: "02", title: "Open Source",    desc: "Apache-2.0. Every line on GitHub." },
  { num: "03", title: "Security-First", desc: "Threat model before every decision." },
  { num: "04", title: "On-Chain Proof", desc: "Every action verifiable on Base." },
];

const members = [
  { id: "alaric", name: "Alaric Volkov", role: "Founder", initials: "AV", active: true },
];

export default function TeamPage() {
  return (
    <PageWrapper hideFooter>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-3"
        style={{ height: "calc(100vh - 80px)" }}
      >
        {/* Header */}
        <div className="flex-shrink-0">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-0.5">Team</p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">The people building GitBranch</h1>
        </div>

        {/* Main grid: [member list] [photo] [content] */}
        <div className="grid grid-cols-[130px_260px_1fr] gap-3 flex-1 min-h-0">

          {/* Col 1: Member sidebar */}
          <div className="flex flex-col gap-2 min-h-0">
            <p className="text-[9px] font-bold tracking-widest uppercase text-muted-foreground px-1 flex-shrink-0">Members</p>
            <div className="flex flex-col gap-1 flex-shrink-0">
              {members.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-center gap-2 rounded-lg px-2 py-2 cursor-default border transition-colors ${
                    m.active
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-transparent hover:bg-muted/40"
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-7 h-7 rounded-full overflow-hidden flex-shrink-0 border border-border">
                    <img src="/alaric.jpg" alt={m.name} className="w-full h-full object-cover object-top" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-foreground leading-tight truncate">{m.name.split(" ")[0]}</p>
                    <p className="text-[9px] text-muted-foreground leading-tight truncate">{m.role}</p>
                  </div>
                </div>
              ))}
            </div>
            {/* Divider + placeholder hint */}
            <div className="mt-auto flex-shrink-0 border-t border-border pt-2">
              <p className="text-[9px] text-muted-foreground/50 px-1 leading-relaxed">More contributors coming.</p>
            </div>
          </div>

          {/* Col 2: Photo card */}
          <div className="border border-emerald-500/40 bg-card rounded-xl overflow-hidden flex flex-col min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden relative">
              <img
                src="/alaric.jpg"
                alt="Alaric Volkov"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            </div>
            <div className="flex-shrink-0 px-4 py-3 border-t border-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[14px] font-bold text-foreground leading-tight">Alaric Volkov</p>
                  <p className="text-[11px] text-muted-foreground">Founder, Lead Developer</p>
                </div>
                <div className="flex gap-1.5">
                  <a href="https://linkedin.com/in/username" target="_blank" rel="noreferrer"
                    className="w-7 h-7 rounded-md border border-border flex items-center justify-center hover:border-emerald-500/60 transition-colors">
                    <LinkedInIcon className="w-3.5 h-3.5 text-[#0A66C2]" />
                  </a>
                  <a href="https://github.com/teamgitbank" target="_blank" rel="noreferrer"
                    className="w-7 h-7 rounded-md border border-border flex items-center justify-center hover:border-emerald-500/60 transition-colors">
                    <GitHubIcon className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Col 3: Right content */}
          <div className="flex flex-col gap-3 min-h-0">
            <div className="flex-shrink-0 border border-border bg-muted/30 rounded-xl px-4 py-3 flex items-center justify-center">
              <DotGrid cols={62} rows={9} dotRadius={2} gap={2} patternFn={netPattern} />
            </div>
            <p className="flex-shrink-0 text-[12px] text-muted-foreground leading-relaxed">
              Architect of the GitVault protocol, IssueOps command layer, RWA integration on Base, and MCP server. Building in public since day one, now fully doxxed and reachable.
            </p>
            <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-3 min-h-0">
              {principles.map((p) => (
                <div key={p.num} className="border border-border bg-card rounded-xl px-4 py-3 flex flex-col justify-center">
                  <span className="text-[10px] font-mono font-bold text-emerald-500 mb-1">{p.num}</span>
                  <p className="text-[13px] font-semibold text-foreground leading-tight mb-0.5">{p.title}</p>
                  <p className="text-[12px] text-muted-foreground leading-snug">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer strip */}
        <div className="flex-shrink-0 border border-border bg-muted/30 rounded-xl px-5 py-3 flex items-center justify-between">
          <p className="text-[12px] text-muted-foreground">
            <span className="font-semibold text-foreground">Built in public.</span>{" "}
            Contributors credited on-chain. Open issues, submit PRs, earn GitScore.
          </p>
          <a
            href="https://github.com/gitbranch"
            target="_blank"
            rel="noreferrer"
            className="flex-shrink-0 inline-flex items-center gap-2 text-[12px] font-medium text-foreground border border-emerald-500/40 rounded-lg px-3 py-1.5 hover:border-emerald-500/70 hover:bg-emerald-500/5 transition-colors ml-4"
          >
            <GitHubIcon className="w-3.5 h-3.5" />
            github.com/gitbranch
          </a>
        </div>
      </motion.div>
    </PageWrapper>
  );
}
