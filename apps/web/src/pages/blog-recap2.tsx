import { motion } from "framer-motion";
import { useLocation } from "wouter";
import {
  CheckCircle2, ArrowLeft, ExternalLink, Shield, Zap, Database,
  Lock, Layers, Code2, Globe, Bot, Coins, GitBranch, Cpu, Package,
} from "lucide-react";
import PageWrapper from "@/components/layout/PageWrapper";

// ── Pixel banner ──────────────────────────────────────────────────────────────
function PixelGrid({ rows = 6, cols = 40, seed = 3 }: { rows?: number; cols?: number; seed?: number }) {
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
            const opacity = n > 0.7 ? 0.55 : n > 0.4 ? 0.2 : 0.06;
            return <div key={c} className="w-[5px] h-[5px] rounded-sm bg-primary" style={{ opacity }} />;
          })}
        </div>
      ))}
    </div>
  );
}

// ── Shared primitives ─────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: string }) {
  return <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">{children}</p>;
}
function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-2xl font-bold text-foreground mb-3">{children}</h2>;
}
function Pass({ children }: { children: string }) {
  return (
    <div className="flex items-start gap-2">
      <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
      <span className="text-[12px] text-muted-foreground font-mono">{children}</span>
    </div>
  );
}
function Tag({ label, color = "primary" }: { label: string; color?: "emerald" | "amber" | "primary" | "blue" | "muted" }) {
  const cls = {
    emerald: "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
    amber:   "text-amber-500 bg-amber-500/10 border-amber-500/30",
    primary: "text-primary bg-primary/10 border-primary/20",
    blue:    "text-blue-500 bg-blue-500/10 border-blue-500/30",
    muted:   "text-muted-foreground bg-muted border-border/50",
  }[color];
  return (
    <span className={`text-[10px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${cls}`}>
      {label}
    </span>
  );
}

// ── Data ──────────────────────────────────────────────────────────────────────
const B20_TOKENS = [
  { ticker: "gitNVDA",  name: "NVIDIA"  },
  { ticker: "gitTSLA",  name: "Tesla"   },
  { ticker: "gitAAPL",  name: "Apple"   },
  { ticker: "gitMSFT",  name: "Microsoft" },
  { ticker: "gitCOIN",  name: "Coinbase" },
  { ticker: "gitSPCX",  name: "SpaceX"  },
  { ticker: "gitMETA",  name: "Meta"    },
  { ticker: "gitGOOGL", name: "Alphabet" },
];

const MCP_AGENTS = [
  "Claude Desktop", "Cursor", "Grok", "Gemini",
  "VSCode Copilot", "Kimi", "WatsonX", "ChatGPT", "Hermes",
];

const B20_FEATURES = [
  { icon: <Shield size={15} />,   title: "Soul-bound",         desc: "Protocol-level transfer policy, not just a Solidity revert." },
  { icon: <Code2 size={15} />,    title: "On-chain memo",      desc: "ABI-encoded githubUserId, issueId, ticker, usdcSpent per mint/burn." },
  { icon: <Lock size={15} />,     title: "Role-based access",  desc: "MINTER_ROLE, BURNER_ROLE, PAUSER_ROLE via OpenZeppelin." },
  { icon: <Database size={15} />, title: "burnBlocked()",      desc: "Freeze and seize for RWA regulatory compliance." },
  { icon: <Zap size={15} />,      title: "Precompile ready",   desc: "One line change in deployStock() when Beryl ships." },
  { icon: <Layers size={15} />,   title: "Parallel with ERC-20", desc: "B20 fire-and-forget alongside ERC-20 primary on every command." },
];

const CROSS_CHAIN_STACK = [
  { name: "CCTP V2",           role: "Bridge USDG: Base to Solana",              detail: "Circle Cross-Chain Transfer Protocol. Attestation-based, trust-minimized." },
  { name: "SimpleSwap",        role: "Fallback bridge (Base USDG to Solana USDG)", detail: "API-based fallback when CCTP window is slow. Automatic route selection." },
  { name: "Jupiter Ultra API", role: "Buy Ondo GM tokens on Solana",              detail: "RFQ model, JIT minting by authorized Ondo solvers. Gasless: solver pays fees." },
  { name: "Ondo Global Markets",role: "Tokenized stocks (SPCXon, TSLAon, etc.)",  detail: "Real SPX exposure on Solana. Redeemable for underlying fund at NAV." },
  { name: "Pyth Oracle",       role: "Live USD price feeds for 548 tickers",      detail: "Sub-second price updates. Used for position P&L and trade confirmation." },
  { name: "Solana Relayer",    role: "Server-side Solana keypair per user",       detail: "Encrypted with AES-256-GCM. Same model as Base relayer. Zero gas for users." },
];

const SPCX_FLOW = [
  "@gitbank buy SPCX 5 USDG in GitHub Issue",
  "Claude Haiku: intent=buy_stock, ticker=SPCX, amount=5",
  "gitUnshield 5 USDG from vault to deployer",
  "CCTP V2: bridge USDG from Base to Solana (or SimpleSwap fallback)",
  "Mint gitUSDCsol (bridge receipt ERC-20) on Base",
  "Jupiter Ultra RFQ: swap USDG for SPCXon on Solana",
  "Burn gitUSDCsol (bridge consumed)",
  "Mint gitSPCX (stock position receipt ERC-20) on Base",
  "Bot posts receipt to GitHub thread with position details",
];

const SECURITY_TABLE = [
  ["Private key stolen",    "Full drain",   "Useless without GitHub auth"],
  ["Approval exploit",      "Full drain",   "No approve(), reverts always"],
  ["Fake pool bait",        "Full drain",   "No approve() to grant"],
  ["Phishing tx",           "Full drain",   "No transfer() to execute"],
  ["Replay attack",         "Full drain",   "5-min deadline + monotonic nonce"],
  ["Quantum key crack",     "Full drain",   "Still needs GitHub identity"],
];

const X402_FLOW = [
  "Bot sends POST to service (e.g. Exa API)",
  "Service returns HTTP 402 with payment instructions",
  "Bot reads requiredAtomic amount from X-Payment header",
  "gitUnshield USDG from vault to deployer wallet",
  "Sign EIP-3009 transferWithAuthorization",
  "Retry POST with X-PAYMENT header containing signed auth",
  "Service verifies on-chain, fulfills request",
  "Bot posts result + receipt to GitHub thread",
];

const SHIPPED = [
  { cat: "Contracts",    item: "GitStockFactory mainnet",      detail: "0x9165...416, Apache-2.0, Basescan verified" },
  { cat: "Contracts",    item: "GitbankAirdrop mainnet",        detail: "0xAa29...80f, batch push-airdrop for token launches" },
  { cat: "Contracts",    item: "B20 contracts x3 (Sepolia)",   detail: "IB20Asset, GitStockTokenB20, GitStockFactoryB20" },
  { cat: "Protocol",     item: "gitStock RWA (ERC-20)",         detail: "548 tickers, Pyth live prices, soul-bound tokens" },
  { cat: "Protocol",     item: "gitSPCX full buy+sell E2E",    detail: "Base USDG to Solana SPCXon and back, all 3 receipts verified" },
  { cat: "Protocol",     item: "x402 payment protocol",         detail: "HTTP 402, EIP-3009, Exa API integration, live on mainnet" },
  { cat: "Protocol",     item: "CCTP V2 + SimpleSwap bridge",  detail: "Base to Solana USDG bridge, automatic fallback routing" },
  { cat: "Protocol",     item: "Jupiter Ultra RFQ",             detail: "Ondo GM token JIT minting, gasless Jito bundles" },
  { cat: "Protocol",     item: "Clanker token launch",          detail: "1-command ERC-20 launch on Base via @gitbank" },
  { cat: "AI",           item: "MCP server (9 assistants)",    detail: "Claude, Cursor, Grok, Gemini, VSCode, Kimi, WatsonX, ChatGPT, Hermes" },
  { cat: "DApp",         item: "AutoGit scaffold",              detail: "AI app builder to GitHub Pages in one command" },
  { cat: "DApp",         item: "Connected Repos",               detail: "Install/manage GitHub App directly from DApp" },
  { cat: "DApp",         item: "OpenHack bounty challenge",     detail: "Public vault, private key published, zero drained" },
  { cat: "Distribution", item: "Binance Web3 Wallet",           detail: "GITBANK indexed and swappable on Base" },
];

export default function BlogRecap2Page() {
  const [, navigate] = useLocation();

  return (
    <PageWrapper>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>

        {/* Back */}
        <button
          onClick={() => navigate("/blog")}
          className="flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors mb-8"
        >
          <ArrowLeft size={13} /> All articles
        </button>

        {/* Header */}
        <div className="mb-10">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-[9px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-primary text-primary-foreground">NEW</span>
            <Tag label="Phase 1" color="emerald" />
            <Tag label="Protocol" color="primary" />
            <Tag label="Security" color="amber" />
            <Tag label="AI" color="blue" />
            <span className="text-[11px] font-mono text-muted-foreground ml-1">June 21, 2026</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 leading-tight max-w-[800px]">
            Month 2 Recap: Everything That Shipped Since Week 1
          </h1>
          <p className="text-[15px] text-muted-foreground leading-relaxed max-w-[700px]">
            gitStock RWA live. Full cross-chain stack (CCTP + Jupiter + Solana). B20 Beryl contracts deployed and tested. x402 agent payments working against a live API. Security proof: private key published for weeks, zero moved. MCP at 9 AI assistants. GITBANK on Binance Web3 Wallet.
          </p>
        </div>

        {/* Pixel banner */}
        <div className="rounded-2xl border border-border bg-muted/30 px-8 py-6 mb-12 overflow-hidden flex items-center justify-center">
          <PixelGrid rows={7} cols={44} seed={3} />
        </div>

        {/* ── Full shipped table ── */}
        <section className="mb-16">
          <SectionLabel>Overview</SectionLabel>
          <SectionHeading>What Shipped Since Week 1</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Week 1 shipped vaults, gitSwap, gitSend, and the relayer. Here is everything built on top of that since May 19.
          </p>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-[90px_200px_1fr] bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Category</span><span>Feature</span><span>Detail</span>
            </div>
            {SHIPPED.map((row, i) => (
              <div key={i} className={`grid grid-cols-[90px_200px_1fr] items-start px-5 py-3 border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="text-[11px] font-mono text-muted-foreground">{row.cat}</span>
                <span className="text-[12px] font-semibold text-foreground">{row.item}</span>
                <span className="text-[12px] text-muted-foreground">{row.detail}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── gitStock RWA ── */}
        <section className="mb-16">
          <SectionLabel>RWA</SectionLabel>
          <SectionHeading>gitStock: 548 Stocks via Pyth Oracle</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            The full RWA stack is live. 548 global stock tickers available via /api/rwa/stocks. Live USD prices via Pyth oracle with sub-second updates. Soul-bound gitStock tokens minted on Base whenever a position opens. Buy or sell directly from any GitHub Issue or PR.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {[
              { n: "548",  label: "Stock tickers" },
              { n: "3",    label: "Token receipts per trade" },
              { n: "0",    label: "Gas paid by user" },
              { n: "Live", label: "Pyth price feeds" },
            ].map(s => (
              <div key={s.label} className="border border-border bg-card rounded-xl p-4 text-center">
                <p className="text-3xl font-black text-foreground mb-1">{s.n}</p>
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { token: "gitUSDCsol", desc: "Bridge receipt. Minted when USDG leaves Base vault. Burned when Solana swap executes. Proof the bridge is in flight." },
              { token: "gitSPCX / gitNVDA / ...", desc: "Stock position receipt (ERC-20 on Base). Soul-bound. Minted on buy. Burned on sell. Holds cost basis + P&L." },
              { token: "gitUSDC",  desc: "USDG held inside the vault. Normal gitToken, same mechanics as Week 1. Starting balance for every RWA trade." },
            ].map(t => (
              <div key={t.token} className="border border-border bg-card rounded-xl p-4">
                <p className="font-mono text-[12px] font-bold text-primary mb-2">{t.token}</p>
                <p className="text-[12px] text-muted-foreground leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Cross-chain stack ── */}
        <section className="mb-16">
          <SectionLabel>Infrastructure</SectionLabel>
          <SectionHeading>Cross-chain Stack</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Six layers work together to move USDG from a Base vault to a Solana stock. All of it is coordinated server-side. Users type one command. The relayer handles everything underneath.
          </p>
          <div className="flex flex-col gap-3 mb-6">
            {CROSS_CHAIN_STACK.map((s, i) => (
              <div key={i} className="border border-border bg-card rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                <div className="shrink-0 sm:w-[170px]">
                  <p className="text-[12px] font-bold text-foreground">{s.name}</p>
                  <p className="text-[11px] text-muted-foreground">{s.role}</p>
                </div>
                <p className="text-[12px] text-muted-foreground leading-relaxed border-t sm:border-t-0 sm:border-l border-border pt-2 sm:pt-0 sm:pl-6">{s.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── SPCX E2E proof ── */}
        <section className="mb-16">
          <SectionLabel>Proof</SectionLabel>
          <SectionHeading>SPCX Full Buy + Sell E2E</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            gitSPCX (SpaceX exposure via Ondo GM on Solana) went through a complete round-trip on mainnet: buy with 5 USDG, hold position, sell back to USDG, all three receipt tokens verified at every stage.
          </p>
          <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-3 border-b border-emerald-500/20 flex items-center justify-between">
              <span className="text-[11px] font-mono text-emerald-400 font-bold uppercase tracking-wider">spcx-e2e.cjs</span>
              <span className="text-[11px] font-mono font-bold text-emerald-400">Buy + Sell + MCP verified</span>
            </div>
            <div className="p-5 flex flex-col gap-2">
              {SPCX_FLOW.map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <span className="text-[10px] font-mono text-emerald-500/60 shrink-0 w-5 pt-0.5">{i + 1}.</span>
                  <span className="text-[12px] text-muted-foreground font-mono">{step}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: "gitUSDCsol minted",  val: "on bridge start" },
              { label: "gitUSDCsol burned",  val: "on Jupiter fill" },
              { label: "gitSPCX minted",     val: "position open" },
              { label: "gitSPCX burned",     val: "position close" },
              { label: "USDG returned",      val: "to vault" },
              { label: "Gas paid by user",   val: "0" },
            ].map(s => (
              <div key={s.label} className="border border-border bg-card rounded-lg px-4 py-3 flex items-center justify-between gap-2">
                <span className="text-[12px] text-muted-foreground">{s.label}</span>
                <span className="text-[12px] font-mono font-bold text-emerald-500">{s.val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── B20 Beryl ── */}
        <section className="mb-16">
          <SectionLabel>Base Beryl</SectionLabel>
          <SectionHeading>B20 gitStock: 3 Contracts, 8 Tokens on Sepolia</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Three Solidity contracts written and tested before Base published the Beryl timeline. Full implementation of the IB20Asset interface. When the precompile deployer address ships, deployStock() changes one line. Everything else stays.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[
              { file: "IB20Asset.sol",          desc: "Interface spec: mintWithMemo, burnWithMemo, setTransferPolicy, burnBlocked." },
              { file: "GitStockTokenB20.sol",    desc: "Soul-bound ERC-20, 9 decimals, Pausable. MintWithMemo and BurnWithMemo events." },
              { file: "GitStockFactoryB20.sol",  desc: "Per-ticker factory. Grants MINTER_ROLE to relayer on deploy." },
            ].map(c => (
              <div key={c.file} className="border border-border bg-card rounded-xl p-4">
                <p className="font-mono text-[12px] font-bold text-foreground mb-2">{c.file}</p>
                <p className="text-[12px] text-muted-foreground leading-relaxed">{c.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            {B20_FEATURES.map(f => (
              <div key={f.title} className="border border-border rounded-lg p-3.5 flex gap-3 bg-card">
                <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center text-primary shrink-0">{f.icon}</div>
                <div>
                  <p className="text-[12px] font-semibold text-foreground mb-0.5">{f.title}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 mb-6">
            {[
              { label: "12/12 Hardhat tests", c: "emerald" },
              { label: "9/9 E2E tests",       c: "emerald" },
              { label: "Apache 2.0",           c: "blue" },
              { label: "Robinhood Testnet",          c: "blue" },
            ].map(p => (
              <span key={p.label} className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-3 py-1.5 rounded-full border ${
                p.c === "emerald" ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/30" : "text-blue-500 bg-blue-500/10 border-blue-500/30"
              }`}><CheckCircle2 size={11} /> {p.label}</span>
            ))}
          </div>

          <div className="border border-border rounded-xl overflow-hidden mb-4">
            <div className="grid grid-cols-[100px_120px_1fr] bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Ticker</span><span>Company</span><span>Status</span>
            </div>
            {B20_TOKENS.map((t, i) => (
              <div key={t.ticker} className={`grid grid-cols-[100px_120px_1fr] items-center px-5 py-3 border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="font-mono text-[13px] font-bold text-primary">{t.ticker}</span>
                <span className="text-[13px] text-foreground">{t.name}</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Deployed on Sepolia
                </span>
              </div>
            ))}
          </div>

          <div className="border border-border rounded-xl p-4 bg-muted/20 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1">GitStockFactoryB20 / Robinhood Testnet</p>
              <p className="font-mono text-[13px] text-foreground">0x793812189573D2896570B4ef1D92B795961ccE5d</p>
            </div>
            <a href="https://sepolia.robinhoodchain.blockscout.com/address/0x793812189573D2896570B4ef1D92B795961ccE5d"
              target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:text-primary/80 transition-colors shrink-0">
              <ExternalLink size={12} /> Basescan
            </a>
          </div>
        </section>

        {/* ── Security proof ── */}
        <section className="mb-16">
          <SectionLabel>Security</SectionLabel>
          <SectionHeading>Private Key on the Table for 2+ Weeks</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            We published the deployer private key in public. Announced it. Left it up. This is not a stunt. The architecture has two independent security layers and breaking one does not help you break the other.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl p-6 text-center">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-500 mb-3">Result after 2+ weeks live</p>
              <p className="text-5xl font-black text-foreground mb-2">0</p>
              <p className="text-[14px] text-muted-foreground">gitAssets moved</p>
            </div>
            <div className="border border-border bg-card rounded-xl p-5 flex flex-col gap-3">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">Two-layer auth required</p>
              {[
                "Layer 1: ECDSA signature from vault owner private key",
                "Layer 2: ECDSA signature from GitBranch relayer server",
                "Relayer only signs after a verified GitHub or X command",
                "Both signatures must be present and valid",
                "Breaking one layer leaves you with nothing",
              ].map(s => (
                <div key={s} className="flex items-start gap-2">
                  <CheckCircle2 size={12} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-[12px] text-muted-foreground">{s}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="border border-border rounded-xl overflow-hidden mb-6">
            <div className="grid grid-cols-3 bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Attack vector</span><span>Standard wallet</span><span>GitBranch vault</span>
            </div>
            {SECURITY_TABLE.map(([v, w, g], i) => (
              <div key={v} className={`grid grid-cols-3 px-5 py-3 text-[12px] border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="text-foreground font-medium">{v}</span>
                <span className="text-red-400">{w}</span>
                <span className="text-emerald-500">{g}</span>
              </div>
            ))}
          </div>
          <div className="border border-amber-500/20 bg-amber-500/5 rounded-xl p-4">
            <p className="text-[12px] text-muted-foreground leading-relaxed">
              The jaredFromSubway drain ($15M+) happened via approval exploit: attacker got the victim to sign an approve(), then called transferFrom(). gitAssets override both functions to revert unconditionally. There is no approve() to sign. There is no transferFrom() to call. The attack surface does not exist.
            </p>
          </div>
        </section>

        {/* ── x402 ── */}
        <section className="mb-16">
          <SectionLabel>AI Payments</SectionLabel>
          <SectionHeading>x402: HTTP 402 Agent-Native Payments</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            The HTTP 402 Payment Required protocol is now live. An AI agent hits a paywalled API, reads the 402 response, signs an EIP-3009 authorization from its GitBranch vault, and retries. No wallet pop-up. No API key. Verified end-to-end against the Exa API on Robinhood Network.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="border border-border bg-card rounded-xl p-5">
              <p className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-3">Technical stack</p>
              <div className="flex flex-col gap-2">
                {[
                  "EIP-3009 transferWithAuthorization (USDG on Base)",
                  "GitBranch vault as agent wallet",
                  "GitHub identity as authorization anchor",
                  "Live API: Exa search (0.007 USDG per query)",
                  "Settlement in ~2 seconds on Robinhood Network",
                ].map(s => (
                  <div key={s} className="flex items-start gap-2">
                    <Zap size={12} className="text-primary shrink-0 mt-0.5" />
                    <span className="text-[12px] text-muted-foreground">{s}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border border-border bg-card rounded-xl p-5">
              <p className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-3">Command</p>
              <div className="bg-muted/40 rounded-lg p-3 mb-3 font-mono text-[12px] text-foreground">
                @gitbranchbot x402-pay https://api.exa.ai/search 0.01 USDG
              </div>
              <div className="flex flex-col gap-2">
                {X402_FLOW.slice(0, 4).map((s, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <span className="text-[10px] font-mono text-primary/60 shrink-0 w-4 pt-0.5">{i + 1}.</span>
                    <span className="text-[12px] text-muted-foreground">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-lg px-5 py-3 flex items-center justify-between gap-4">
            <span className="text-[12px] text-muted-foreground">Exa API payment: 0.007 USDG from mainnet vault (GH ID 11111111). Full flow confirmed on-chain.</span>
            <span className="text-[11px] font-mono font-bold text-emerald-500 shrink-0">MAINNET LIVE</span>
          </div>
        </section>

        {/* ── Clanker + Airdrop ── */}
        <section className="mb-16">
          <SectionLabel>Token Infrastructure</SectionLabel>
          <SectionHeading>Token Launch + GitbankAirdrop</SectionHeading>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="border border-border bg-card rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center text-primary">
                  <Coins size={15} />
                </div>
                <p className="text-[13px] font-bold text-foreground">Clanker Token Launch</p>
              </div>
              <p className="text-[13px] text-muted-foreground leading-relaxed mb-3">
                Launch a new ERC-20 on Base in one GitHub comment. Bot calls the Clanker API, deploys the token, records the contract address in DB, and posts the Basescan link back to the thread.
              </p>
              <div className="bg-muted/40 rounded-lg px-3 py-2 font-mono text-[12px] text-foreground">
                @gitbranchbot launch MY_TOKEN name:"My Token" supply:1000000
              </div>
            </div>
            <div className="border border-border bg-card rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center text-primary">
                  <Package size={15} />
                </div>
                <p className="text-[13px] font-bold text-foreground">GitbankAirdrop</p>
              </div>
              <p className="text-[13px] text-muted-foreground leading-relaxed mb-3">
                Batch push-airdrop contract for token launches. Send tokens to multiple GitHub IDs in one transaction. Deployer is owner. Used for contributor reward distributions.
              </p>
              <a href="https://robinhoodchain.blockscout.com/address/0xAa29D8644EB53796eE123b09e3D9177CC99C480f"
                target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] font-mono text-primary hover:text-primary/80 transition-colors">
                <ExternalLink size={11} /> 0xAa29...80f on Basescan
              </a>
            </div>
          </div>
        </section>

        {/* ── MCP 9 agents ── */}
        <section className="mb-16">
          <SectionLabel>AI Integrations</SectionLabel>
          <SectionHeading>MCP Server: 3 to 9 AI Assistants</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Week 1 shipped Claude Desktop, Cursor, and Grok. Six more assistants confirmed working against the live /api/mcp StreamableHTTP endpoint. Every assistant can read vault balances, check positions, and queue commands on behalf of a GitHub user.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            {MCP_AGENTS.map((a, i) => (
              <div key={a} className={`border rounded-lg px-4 py-3 flex items-center gap-3 bg-card ${i < 3 ? "border-emerald-500/40" : "border-border"}`}>
                <Bot size={13} className={i < 3 ? "text-emerald-500" : "text-muted-foreground"} />
                <span className="text-[13px] font-medium text-foreground">{a}</span>
                <span className="ml-auto text-[10px] font-mono font-bold text-emerald-500">LIVE</span>
              </div>
            ))}
          </div>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-[180px_1fr] bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Tool</span><span>What it does</span>
            </div>
            {[
              ["vault_info",          "Read gitToken balances for any GitHub user"],
              ["get_transactions",    "Transaction history from vault DB"],
              ["get_project_status",  "Project budget and task completion"],
              ["list_repos",          "Connected GitHub repos for user"],
              ["request_deposit",     "Queue a gitShield command"],
              ["request_withdraw",    "Queue a gitUnshield command"],
              ["request_swap",        "Queue a gitSwap command"],
              ["request_transfer",    "Queue a gitSend command"],
              ["request_launch_token","Queue a token launch"],
              ["request_buy_stock",   "Queue a gitStock buy"],
              ["request_sell_stock",  "Queue a gitStock sell"],
              ["list_stocks",         "All 548 RWA tickers with contract status"],
              ["get_stock_price",     "Live Pyth price for any ticker"],
              ["get_rwa_portfolio",   "Current positions with live P&L"],
              ["check_pending",       "Check if a pending MCP command was executed"],
            ].map(([t, d], i) => (
              <div key={t} className={`grid grid-cols-[180px_1fr] px-5 py-2.5 border-b border-border/50 last:border-b-0 text-[12px] ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="font-mono text-foreground">{t}</span>
                <span className="text-muted-foreground">{d}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── AutoGit ── */}
        <section className="mb-16">
          <SectionLabel>DApp</SectionLabel>
          <SectionHeading>AutoGit: AI App Builder to GitHub Pages</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            AutoGit is a scaffold tool built into the GitBranch DApp. Describe what you want to build, and AutoGit generates the full project structure, creates a GitHub repo, and deploys to GitHub Pages in one session. Connected to the same GitHub App as the bot.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { icon: <Cpu size={15} />,       label: "AI scaffold generation",    desc: "Describes the project, generates full file tree." },
              { icon: <GitBranch size={15} />, label: "Repo creation + push",      desc: "Creates GitHub repo via App installation. Pushes generated files." },
              { icon: <Globe size={15} />,     label: "GitHub Pages deploy",       desc: "Enables Pages on the repo. Live URL within seconds." },
            ].map(s => (
              <div key={s.label} className="border border-border bg-card rounded-xl p-4 flex flex-col gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">{s.icon}</div>
                <p className="text-[13px] font-semibold text-foreground">{s.label}</p>
                <p className="text-[12px] text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Binance ── */}
        <section className="mb-16">
          <SectionLabel>Distribution</SectionLabel>
          <SectionHeading>GITBANK on Binance Web3 Wallet</SectionHeading>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            GITBANK is indexed and swappable on Binance Web3 Wallet on Base. Not every Base token gets surfaced here. The aggregator picks up tokens with verified on-chain activity and routable DEX liquidity.
          </p>
          <div className="border border-border bg-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider mb-1">GITBANK token on Base</p>
              <p className="font-mono text-[12px] text-foreground">0xc21dd0ee043930711c2a3e55f39c7d3144d09b07</p>
            </div>
            <a href="https://web3.binance.com/en/token/base/0xc21dd0ee043930711c2a3e55f39c7d3144d09b07"
              target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:text-primary/80 transition-colors shrink-0">
              <ExternalLink size={12} /> Binance Web3 Wallet
            </a>
          </div>
        </section>

        {/* ── Deployed contracts summary ── */}
        <section className="mb-8">
          <SectionLabel>Mainnet</SectionLabel>
          <SectionHeading>Deployed Contracts</SectionHeading>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-[160px_1fr_auto] bg-muted/60 border-b border-border px-5 py-2.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              <span>Contract</span><span>Address</span><span>Scan</span>
            </div>
            {[
              { name: "GitVaultFactory",  addr: "0xAA0a4ff46733EBaE8E658642A1314f18980fc77B", url: "https://robinhoodchain.blockscout.com/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B" },
              { name: "GitVault impl",    addr: "0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9", url: "https://robinhoodchain.blockscout.com/address/0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9" },
              { name: "GitStockFactory",  addr: "0x916542efC65b82Ab1a8d64DFB695621c9b810416", url: "https://robinhoodchain.blockscout.com/address/0x916542efC65b82Ab1a8d64DFB695621c9b810416" },
              { name: "GitbankAirdrop",   addr: "0xAa29D8644EB53796eE123b09e3D9177CC99C480f", url: "https://robinhoodchain.blockscout.com/address/0xAa29D8644EB53796eE123b09e3D9177CC99C480f" },
            ].map((c, i) => (
              <div key={c.name} className={`grid grid-cols-[160px_1fr_auto] items-center px-5 py-3 border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="font-mono text-[12px] font-semibold text-foreground">{c.name}</span>
                <span className="font-mono text-[11px] text-muted-foreground truncate">{c.addr}</span>
                <a href={c.url} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1 text-[11px] font-mono text-primary hover:text-primary/80 transition-colors ml-4 shrink-0">
                  <ExternalLink size={10} /> View
                </a>
              </div>
            ))}
          </div>
        </section>

      </motion.div>
    </PageWrapper>
  );
}
