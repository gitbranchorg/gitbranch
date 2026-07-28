import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft, ExternalLink, CheckCircle2, Zap } from "lucide-react";
import PageWrapper from "@/components/layout/PageWrapper";

const CONTRACTS = [
  { name: "GitVaultFactory", addr: "0xAA0a4ff46733EBaE8E658642A1314f18980fc77B", scan: "https://robinhoodchain.blockscout.com/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B" },
  { name: "GitVault impl",   addr: "0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9", scan: "https://robinhoodchain.blockscout.com/address/0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9" },
  { name: "GitStockFactory", addr: "0x916542efC65b82Ab1a8d64DFB695621c9b810416", scan: "https://robinhoodchain.blockscout.com/address/0x916542efC65b82Ab1a8d64DFB695621c9b810416" },
];

const TXS = [
  { cmd: "@gitbank deposit 4 USDG", op: "gitShield",   hash: "0x015f0ce5...040e", url: "https://robinhoodchain.blockscout.com/tx/0x015f0ce59b43199c988da668d985beed53223d54dac8937ab0eefa792493040e" },
  { cmd: "@gitbank swap 2 USDG to WETH", op: "gitSwap", hash: "0xf4569483...22c8", url: "https://robinhoodchain.blockscout.com/tx/0xf4569483331a0648d91742cb209ef297a6fbd0599d5ea13a44dc72cb624822c8" },
];

const RELAYER_STEPS = [
  { step: "1", label: "User types @gitbank command in GitHub Issue" },
  { step: "2", label: "GitHub webhook fires to GitBranch API server" },
  { step: "3", label: "Claude Haiku parses intent (command, token, amount)" },
  { step: "4", label: "Relayer builds and signs transaction using vault key" },
  { step: "5", label: "Transaction broadcast to Robinhood Network (deployer pays gas)" },
  { step: "6", label: "On-chain confirmation, receipt posted back to Issue thread" },
];

const MCP_TOOLS = [
  "gitbank_vault_info",
  "gitbank_command",
  "gitbank_rwa_portfolio",
  "gitbank_list_stocks",
  "gitbank_stock_price",
];

function PixelGrid({ rows = 5, cols = 32, seed = 7 }: { rows?: number; cols?: number; seed?: number }) {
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
            const opacity = n > 0.72 ? 0.55 : n > 0.42 ? 0.2 : 0.06;
            return <div key={c} className="w-[5px] h-[5px] rounded-sm bg-primary" style={{ opacity }} />;
          })}
        </div>
      ))}
    </div>
  );
}

export default function BlogRecap1Page() {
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
            {["Phase 1", "Product"].map(t => (
              <span key={t} className="text-[10px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded border text-emerald-500 bg-emerald-500/10 border-emerald-500/30">{t}</span>
            ))}
            <span className="text-[11px] font-mono text-muted-foreground ml-1">May 19, 2026</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 leading-tight max-w-[760px]">
            Week 1 Recap: GitBranch Goes Live on Robinhood Network
          </h1>
          <p className="text-[15px] text-muted-foreground leading-relaxed max-w-[680px]">
            Vaults deployed, first transactions executed on Robinhood Network. The gitSwap fix shipped same day. Relayer model proven under real load. MCP server live for AI agents.
          </p>
        </div>

        {/* Pixel banner */}
        <div className="rounded-2xl border border-border bg-muted/30 px-8 py-6 mb-12 overflow-hidden flex items-center justify-center">
          <PixelGrid rows={6} cols={42} seed={7} />
        </div>

        {/* ── Contracts ── */}
        <section className="mb-14">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Deployment</p>
          <h2 className="text-2xl font-bold text-foreground mb-3">Contracts on Robinhood Network</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            GitVaultFactory deployed via EIP-1167 minimal proxy pattern. Each vault is a cheap clone anchored to the owner's permanent GitHub user ID. Deployer is also feeCollector.
          </p>
          <div className="border border-border rounded-xl overflow-hidden mb-4">
            <div className="grid grid-cols-[160px_1fr_auto] bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Contract</span><span>Address</span><span>Scan</span>
            </div>
            {CONTRACTS.map((c, i) => (
              <div key={c.name} className={`grid grid-cols-[160px_1fr_auto] items-center px-5 py-3 border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="font-mono text-[12px] font-semibold text-foreground">{c.name}</span>
                <span className="font-mono text-[11px] text-muted-foreground truncate">{c.addr}</span>
                <a href={c.scan} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1 text-[11px] font-mono text-primary hover:text-primary/80 transition-colors ml-4 shrink-0">
                  <ExternalLink size={10} /> Basescan
                </a>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 text-[12px] font-mono text-muted-foreground">
            <span>Deployer: <span className="text-foreground">0x1e66...CF02</span></span>
            <span>relayerSigner: <span className="text-foreground">0x750E...F510</span></span>
            <span>Chain: <span className="text-foreground">Robinhood Network (8453)</span></span>
            <span>Date: <span className="text-foreground">2026-05-19</span></span>
          </div>
        </section>

        {/* ── gitSwap fix ── */}
        <section className="mb-14">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Bug Fix</p>
          <h2 className="text-2xl font-bold text-foreground mb-3">gitSwap Fix: Gross vs Net amountIn</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Surfaced on day one. Root cause: routerData was built with gross amountIn but the vault only approves the net amount to the DEX router after fee collection. Uniswap's transferFrom failed because gross exceeded what was approved.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="border border-red-500/30 bg-red-500/5 rounded-xl p-4">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-red-400 mb-3">Before (broken)</p>
              <pre className="text-[12px] font-mono text-red-300 leading-relaxed">{`buildSwapRouterData(
  grossAmount,   // WRONG
  minOut,
  tokenIn,
  tokenOut,
)`}</pre>
              <p className="text-[12px] text-muted-foreground mt-3">Uniswap transferFrom fails: gross &gt; approved</p>
            </div>
            <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl p-4">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-400 mb-3">After (fixed)</p>
              <pre className="text-[12px] font-mono text-emerald-300 leading-relaxed">{`const net = computeSwapNetAmount(
  grossAmount,
  FEE_SWAP_BPS,    // 30
  MINIMUM_FEE,     // 1e5
);
buildSwapRouterData(net, ...)`}</pre>
              <p className="text-[12px] text-muted-foreground mt-3">Mirrors GitVault._collectFee exactly</p>
            </div>
          </div>
          <div className="border border-border bg-card rounded-lg px-4 py-3 flex items-center gap-3">
            <Zap size={14} className="text-amber-500 shrink-0" />
            <p className="text-[12px] text-muted-foreground">Fee tier also changed from 3000 (0.3%) to 500 (0.05%). USDG/WETH 0.05% pool is the primary pool on Base.</p>
          </div>
        </section>

        {/* ── Relayer flow ── */}
        <section className="mb-14">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Architecture</p>
          <h2 className="text-2xl font-bold text-foreground mb-3">Relayer Model</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Users pay zero ETH. The deployer account funds all gas. Commands flow from GitHub through Claude Haiku NLP, the relayer builds and signs, and Base executes.
          </p>
          <div className="flex flex-col gap-0">
            {RELAYER_STEPS.map((s, i) => (
              <div key={s.step} className="flex gap-4 items-start">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">{s.step}</div>
                  {i < RELAYER_STEPS.length - 1 && <div className="w-px h-5 bg-border mt-1" />}
                </div>
                <p className="text-[13px] text-muted-foreground leading-relaxed pt-1 pb-4">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── On-chain proof ── */}
        <section className="mb-14">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">On-chain Proof</p>
          <h2 className="text-2xl font-bold text-foreground mb-3">First Transactions on Robinhood Network</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Test vault: 0x70Bf2cac89926f6E1a5592BB4b2645377e097495 (GH ID 11111111). Vault nonce incremented 2 to 4. Deployer paid all gas.
          </p>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-[1fr_120px_160px_auto] bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Command</span><span>Operation</span><span>Tx Hash</span><span>Scan</span>
            </div>
            {TXS.map((t, i) => (
              <div key={t.cmd} className={`grid grid-cols-[1fr_120px_160px_auto] items-center px-5 py-3.5 border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="font-mono text-[11px] text-muted-foreground truncate">{t.cmd}</span>
                <span className="text-[12px] font-semibold text-foreground">{t.op}</span>
                <span className="font-mono text-[11px] text-muted-foreground">{t.hash}</span>
                <a href={t.url} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1 text-[11px] font-mono text-primary hover:text-primary/80 transition-colors ml-4 shrink-0">
                  <ExternalLink size={10} /> View
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* ── MCP ── */}
        <section className="mb-8">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">AI Agents</p>
          <h2 className="text-2xl font-bold text-foreground mb-3">MCP Server Live</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            MCP server deployed at /api/mcp using StreamableHTTP transport. Claude Desktop, Cursor, and Grok confirmed working against the live server in Week 1. 5 tools available at launch.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MCP_TOOLS.map(tool => (
              <div key={tool} className="border border-border bg-card rounded-lg px-4 py-3 flex items-center gap-2.5">
                <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                <span className="font-mono text-[12px] text-foreground">{tool}</span>
              </div>
            ))}
          </div>
        </section>

      </motion.div>
    </PageWrapper>
  );
}
