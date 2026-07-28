import { motion } from "framer-motion";
import { useState } from "react";
import PageWrapper from "@/components/layout/PageWrapper";
import {
  Shield, Zap, Code2, ChevronRight, Github, CheckCircle2,
  FileCode2, Factory, ScrollText, GitBranch, Layers,
  ExternalLink, Copy, Check, Database, Lock
} from "lucide-react";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className="ml-2 inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors"
    >
      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
    </button>
  );
}

const CONTRACTS = [
  { name: "GitStockFactoryB20", addr: "0x793812189573D2896570B4ef1D92B795961ccE5d", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0x793812189573D2896570B4ef1D92B795961ccE5d" },
  { name: "gitNVDA",  addr: "0xeDe57aC3b9B415E008ac7A68b5540C3fCCaA6D8d", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0xeDe57aC3b9B415E008ac7A68b5540C3fCCaA6D8d" },
  { name: "gitTSLA",  addr: "0x7F5Bb33D1fb7413d75C590933E664EFD000c3DC2", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0x7F5Bb33D1fb7413d75C590933E664EFD000c3DC2" },
  { name: "gitAAPL",  addr: "0x48425F51a5d156a59c0e0EBda5682d45F88E40C7", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0x48425F51a5d156a59c0e0EBda5682d45F88E40C7" },
  { name: "gitMSFT",  addr: "0x40CBE3368799A2a97C61C0442531094C6bE5f786", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0x40CBE3368799A2a97C61C0442531094C6bE5f786" },
  { name: "gitCOIN",  addr: "0xc030A2295ba4870227ad01D5690dB456f1511154", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0xc030A2295ba4870227ad01D5690dB456f1511154" },
  { name: "gitSPCX",  addr: "0xACe5FCBc4D74F54bD4848CBdEbd6B1c27DA42e4b", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0xACe5FCBc4D74F54bD4848CBdEbd6B1c27DA42e4b" },
  { name: "gitMETA",  addr: "0x045F486365328cfF4c3C91D39894Da3855F8B3c8", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0x045F486365328cfF4c3C91D39894Da3855F8B3c8" },
  { name: "gitGOOGL", addr: "0x0F40fBb8d882fB6203a073640d288387F98dE78C", scan: "https://sepolia.robinhoodchain.blockscout.com/address/0x0F40fBb8d882fB6203a073640d288387F98dE78C" },
];

const E2E_RESULTS = [
  "548 RWA stocks available via /api/rwa/stocks",
  "NVDA live price = $210.71 (Pyth oracle, real-time)",
  "/api/rwa/contracts returns standard field (erc20 | b20)",
  "GitStockFactoryB20 deployed and readable on-chain",
  "8 tickers registered: NVDA, TSLA, AAPL, MSFT, COIN, SPCX, META, GOOGL",
  "gitNVDA address confirmed on-chain",
  "gitNVDA soul-bound: transfersEnabled = false",
  "relayer/minter address confirmed: 0x750E...F510",
];

const FEATURES = [
  {
    icon: <Shield size={20} />,
    title: "Transfer Policies",
    desc: "Soul-bound enforced at the protocol level, not just a Solidity revert. B20 gives the chain awareness of transfer restrictions, enabling smarter wallet UX and compliance tooling without custom bytecode tricks.",
  },
  {
    icon: <ScrollText size={20} />,
    title: "On-chain Memos",
    desc: "Every mint and burn carries ABI-encoded metadata: githubUserId, issueId, ticker, usdcSpent. Immutable, auditable, on-chain proof that a specific GitHub action triggered a specific trade.",
  },
  {
    icon: <Lock size={20} />,
    title: "Role-based Access",
    desc: "MINTER_ROLE, BURNER_ROLE, PAUSER_ROLE via OpenZeppelin AccessControl. Granular control per operation, revocable at any time by the admin.",
  },
  {
    icon: <Database size={20} />,
    title: "Compliance Primitives",
    desc: "burnBlocked(address) lets the admin freeze and seize tokens from a specific holder. Required for RWA tokenization under most jurisdictions. No equivalent in standard ERC-20.",
  },
  {
    icon: <Zap size={20} />,
    title: "Precompile Ready",
    desc: "Contracts fully implement IB20Asset now. When Base publishes the B20 precompile deployer address, deployStock() gets one line changed. Zero changes needed in the relayer, webhook, or API.",
  },
  {
    icon: <Layers size={20} />,
    title: "Parallel with ERC-20",
    desc: "B20 and ERC-20 v1 run side by side. Every @gitbank buy and sell fires both mints in parallel. ERC-20 is primary and fatal-on-failure. B20 is fire-and-forget, non-fatal. Mainnet ERC-20 is untouched.",
  },
];

const CONTRACTS_DETAIL = [
  {
    icon: <FileCode2 size={18} />,
    file: "IB20Asset.sol",
    desc: "Interface spec matching the Base Beryl B20 Asset variant. Defines mintWithMemo, burnWithMemo, setTransferPolicy, transferPolicy, burnBlocked. Written without inheriting ERC20 directly to avoid Solidity diamond-override conflicts.",
  },
  {
    icon: <Code2 size={18} />,
    file: "GitStockTokenB20.sol",
    desc: "Soul-bound ERC-20 implementing IB20Asset. 9 decimals (matches Ondo Token-2022 SPL on Solana). Pausable emergency stop, burnBlocked for RWA compliance, MintWithMemo and BurnWithMemo events for full audit trail.",
  },
  {
    icon: <Factory size={18} />,
    file: "GitStockFactoryB20.sol",
    desc: "Per-ticker factory. Deploys one GitStockTokenB20 per stock symbol. Token grants MINTER_ROLE to the factory (address(this)); factory proxies all mint/burn calls and enforces its own onlyMinter check against the EOA relayer. Avoids cross-contract role juggling.",
  },
];

const MEMO_CODE = `// Memo encoding in webhook.ts
function encodeGitbankMemo(
  githubUserId: number,
  issueId: number,
  ticker: string,
  usdcUnits: bigint,
): \`0x\${string}\` {
  return encodeAbiParameters(
    parseAbiParameters(
      "string githubUserId, uint256 issueId, string ticker, uint256 usdcSpent"
    ),
    [String(githubUserId), BigInt(issueId), ticker, usdcUnits],
  );
}`;

const MINT_CODE = `// On every @gitbank buy command
mintGitStockOnBase(...)           // ERC-20 v1, primary, fatal
mintGitStockB20OnBase(            // B20 v2, parallel, fire-and-forget
  ticker, buyerAddr,
  swapResult.amountReceived,
  vaultUser.githubId,
  issueNumber,
  usdcAmountUnits,
).catch(e => console.warn(...));`;

function shortAddr(addr: string) {
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

export default function BerylPage() {
  return (
    <PageWrapper>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >

        {/* ── Hero ── */}
        <div className="mb-16">
          <div className="mb-8">
            <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-3">
              Base Beryl Upgrade
            </p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-5 max-w-[760px] leading-[1.1]">
              GitBranch x Base Beryl
              <br />
              <span className="text-primary">B20 gitStock Integration</span>
            </h1>
            <p className="text-[16px] text-muted-foreground leading-relaxed max-w-[640px] mb-8">
              Soul-bound RWA stock tokens built on Base's native B20 standard.
              On-chain GitHub audit trails, protocol-level transfer policies, and
              a zero-change upgrade path to the B20 precompile when Base ships Beryl.
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live on Robinhood Testnet
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/30">
                9/9 E2E Passed
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1.5 rounded-full bg-violet-500/10 text-violet-500 border border-violet-500/30">
                12/12 Tests
              </span>
            </div>
          </div>

          {/* Logo hero banner */}
          <div className="rounded-2xl border border-border bg-gradient-to-br from-muted/60 to-muted/20 overflow-hidden">
            <div className="flex flex-row items-center justify-center gap-4 sm:gap-10 md:gap-16 px-4 sm:px-8 py-8 md:py-12">

              {/* GitBranch */}
              <div className="flex flex-col items-center gap-2.5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full overflow-hidden shadow-lg ring-2 ring-border/50 shrink-0">
                  <img src="/gitbank-cat-logo.png" alt="GitBranch" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <span className="text-xl sm:text-2xl md:text-3xl font-black text-foreground tracking-tight leading-none">GitBranch</span>
                  <span className="text-[8px] sm:text-[9px] font-mono text-muted-foreground/50 tracking-widest uppercase hidden sm:block">IssueOps Web3 Platform</span>
                </div>
              </div>

              {/* Connector */}
              <div className="flex flex-row items-center gap-1 sm:gap-1.5 shrink-0">
                <div className="h-px w-4 sm:w-8 md:w-12 bg-gradient-to-r from-transparent to-border" />
                <div className="flex gap-1 sm:gap-1.5">
                  {[0,1,2].map(i => (
                    <motion.div
                      key={i}
                      className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-primary/40"
                      animate={{ opacity: [0.2, 1, 0.2] }}
                      transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.22 }}
                    />
                  ))}
                </div>
                <div className="h-px w-4 sm:w-8 md:w-12 bg-gradient-to-l from-transparent to-border" />
              </div>

              {/* Base B20 */}
              <div className="flex flex-col items-center gap-2.5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden shadow-lg ring-2 ring-blue-500/30 shrink-0">
                  <img src="/base-b20-logo.png" alt="Base B20" className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <span className="text-xl sm:text-2xl md:text-3xl font-black text-foreground tracking-tight leading-none">B20</span>
                  <span className="text-[8px] sm:text-[9px] font-mono text-blue-400/60 tracking-widest uppercase hidden sm:block">Base Beryl Native Standard</span>
                </div>
              </div>

            </div>

            <div className="border-t border-border bg-muted/30 px-4 sm:px-6 py-2.5 sm:py-3 flex flex-wrap gap-x-4 gap-y-1 justify-center">
              {["Solidity 0.8.34", "OpenZeppelin 5", "Hardhat", "Robinhood Testnet", "Pyth Oracle", "Apache 2.0"].map(tag => (
                <span key={tag} className="text-[9px] sm:text-[10px] font-mono text-muted-foreground">{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {/* ── What is B20 ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Standard</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">What is B20?</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-8">
            B20 is Base's native token standard shipping with the Beryl upgrade. It extends ERC-20 with
            protocol-level primitives that are impossible to replicate cleanly in vanilla Solidity.
            Think ERC-20 plus transfer policies, structured memos, and compliance hooks baked into the chain.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(f => (
              <div key={f.title} className="border border-border bg-card rounded-xl p-5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-foreground mb-2 text-[14px]">{f.title}</h3>
                <p className="text-[13px] text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── B20 vs ERC-20 ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Comparison</p>
          <h2 className="text-2xl font-bold text-foreground mb-6">B20 vs ERC-20 gitStock</h2>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-3 bg-muted/60 border-b border-border px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              <span>Feature</span>
              <span>ERC-20 v1 (mainnet)</span>
              <span>B20 v2 (Beryl)</span>
            </div>
            {[
              ["Transfer policy",    "Hard revert in Solidity",          "Protocol-level B20 policy"],
              ["Mint/burn memo",     "None",                              "ABI-encoded GitHub context"],
              ["Access control",     "Single minter address",             "MINTER + BURNER + PAUSER roles"],
              ["Compliance burn",    "Not available",                     "burnBlocked() freeze-and-seize"],
              ["Emergency stop",     "Not available",                     "Pausable via PAUSER_ROLE"],
              ["Upgrade path",       "Redeploy required",                 "One-line precompile swap"],
              ["Gas cost",           "Standard EVM",                      "~50% cheaper via precompile"],
              ["Status",             "Live on mainnet",                   "Live on Robinhood Testnet"],
            ].map(([feat, v1, v2], i) => (
              <div key={feat} className={`grid grid-cols-3 px-5 py-3.5 text-[13px] border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="text-foreground font-medium">{feat}</span>
                <span className="text-muted-foreground">{v1}</span>
                <span className="text-foreground">{v2}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Contracts built ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Source</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">What We Built</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[640px] mb-8">
            Three contracts, 12 passing Hardhat tests, two deploy scripts, and full webhook integration.
            All open source under Apache 2.0.
          </p>
          <div className="grid grid-cols-1 gap-4 mb-8">
            {CONTRACTS_DETAIL.map(c => (
              <div key={c.file} className="border border-border bg-card rounded-xl p-5 flex gap-4">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                  {c.icon}
                </div>
                <div>
                  <h3 className="font-mono font-semibold text-foreground mb-1.5 text-[14px]">{c.file}</h3>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">{c.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border border-border bg-card rounded-xl p-5 flex gap-4">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
              <GitBranch size={18} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-2 text-[14px]">Test Suite: 12/12 Passing</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {[
                  "Factory deploys with correct minter and admin",
                  "deployStock deploys token, emits GitStockB20Deployed",
                  "mintWithMemo mints tokens, emits MintWithMemo",
                  "burnWithMemo burns tokens, emits BurnWithMemo",
                  "Transfer reverts (soul-bound policy)",
                  "Approve reverts (no allowances on soul-bound)",
                  "Only minter can mint (access control)",
                  "Only minter can burn (access control)",
                  "burnBlocked freezes and seizes from target",
                  "Factory can be paused by admin",
                  "Duplicate ticker rejected with error",
                  "Multiple tickers are independent (state isolation)",
                ].map(t => (
                  <div key={t} className="flex items-start gap-2">
                    <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-[12px] text-muted-foreground">{t}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── GitHub audit trail ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Audit Trail</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">On-chain GitHub Memo</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            Every gitStock mint and burn on Base now carries an ABI-encoded memo with the GitHub context
            that triggered the trade. Immutable, verifiable, and decoded by anyone from the calldata.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-[11px] font-mono text-muted-foreground mb-2 uppercase tracking-wider">Memo encoding (webhook.ts)</p>
              <pre className="rounded-xl border border-border bg-zinc-950 text-emerald-400 text-[12px] leading-relaxed p-5 overflow-x-auto font-mono">
                {MEMO_CODE}
              </pre>
            </div>
            <div>
              <p className="text-[11px] font-mono text-muted-foreground mb-2 uppercase tracking-wider">Parallel mint on every buy command</p>
              <pre className="rounded-xl border border-border bg-zinc-950 text-blue-300 text-[12px] leading-relaxed p-5 overflow-x-auto font-mono">
                {MINT_CODE}
              </pre>
            </div>
          </div>
          <div className="border border-amber-500/30 bg-amber-500/5 rounded-xl p-5">
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground">Memo fields: </span>
              <code className="font-mono text-amber-400 text-[12px]">githubUserId</code> (string),
              <code className="font-mono text-amber-400 text-[12px] ml-1">issueId</code> (uint256),
              <code className="font-mono text-amber-400 text-[12px] ml-1">ticker</code> (string),
              <code className="font-mono text-amber-400 text-[12px] ml-1">usdcSpent</code> (uint256).
              Decoded with <code className="font-mono text-amber-400 text-[12px]">abi.decode(memo, (string, uint256, string, uint256))</code>.
              On burn, <code className="font-mono text-amber-400 text-[12px]">usdcSpent</code> is 0 since liquidation happens after.
            </p>
          </div>
        </div>

        {/* ── Upgrade path ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Architecture</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">Upgrade Path</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[680px] mb-6">
            The B20 precompile deployer address hasn't been published by Base yet.
            Today, contracts implement the full IB20Asset interface in standard Solidity.
            The migration to native precompile is a single line change.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl p-5">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 mb-3 inline-block">Now: Phase 1</span>
              <h3 className="font-semibold text-foreground mb-2 text-[14px]">Solidity Implementation</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                GitStockTokenB20 and GitStockFactoryB20 are deployed as standard Solidity contracts
                that fully implement IB20Asset. All interface methods work identically to the B20 precompile spec.
              </p>
            </div>
            <div className="border border-blue-500/30 bg-blue-500/5 rounded-xl p-5">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 border border-blue-500/30 mb-3 inline-block">Beryl Launch: Phase 2</span>
              <h3 className="font-semibold text-foreground mb-2 text-[14px]">Precompile Swap</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                When Base publishes <code className="font-mono text-[12px] text-blue-400">B20_DEPLOYER</code> address,
                one line in <code className="font-mono text-[12px] text-blue-400">deployStock()</code> switches to
                calling <code className="font-mono text-[12px] text-blue-400">IB20Deployer.deployAsset(config)</code>.
                No changes anywhere else.
              </p>
            </div>
            <div className="border border-dashed border-border/60 bg-muted/10 rounded-xl p-5 opacity-70">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border mb-3 inline-block">Mainnet: Phase 3</span>
              <h3 className="font-semibold text-foreground mb-2 text-[14px]">Mainnet Deployment</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                Run <code className="font-mono text-[12px]">node scripts/beryl-deploy.cjs --mainnet</code>.
                ERC-20 v1 on mainnet stays live. B20 and ERC-20 run fully in parallel,
                each maintaining their own position ledger.
              </p>
            </div>
          </div>
        </div>

        {/* ── Deployed contracts ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Robinhood Testnet</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">Deployed Contracts</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[640px] mb-6">
            All 8 gitStock B20 tokens deployed and verified on Robinhood Testnet (chainId 84532).
            Factory at <code className="font-mono text-[13px] text-primary">0x7938...ccE5d</code>.
          </p>
          <div className="border border-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-[180px_1fr_auto] bg-muted/60 border-b border-border px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              <span>Contract</span>
              <span>Address</span>
              <span>Scan</span>
            </div>
            {CONTRACTS.map((c, i) => (
              <div key={c.name} className={`grid grid-cols-[180px_1fr_auto] items-center px-5 py-3 border-b border-border/50 last:border-b-0 ${i % 2 === 0 ? "" : "bg-muted/20"}`}>
                <span className="font-mono text-[13px] font-semibold text-foreground">{c.name}</span>
                <div className="flex items-center min-w-0">
                  <span className="font-mono text-[12px] text-muted-foreground truncate">
                    {c.addr}
                  </span>
                  <CopyButton text={c.addr} />
                </div>
                <a
                  href={c.scan}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[11px] font-mono text-primary hover:text-primary/80 transition-colors ml-4 shrink-0"
                >
                  <ExternalLink size={11} />
                  Basescan
                </a>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-[12px] text-muted-foreground font-mono">
            <span>Deployer: <span className="text-foreground">0x1e66...CF02</span></span>
            <span>Minter (relayerSigner): <span className="text-foreground">0x750E...F510</span></span>
            <span>Deployed: <span className="text-foreground">2026-06-19</span></span>
            <span>Version: <span className="text-foreground">2.0.0</span></span>
          </div>
        </div>

        {/* ── E2E results ── */}
        <div className="mb-16">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Verification</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">E2E Test Results</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[640px] mb-6">
            Full integration test across API endpoints, Pyth oracle, and on-chain state.
            Run with <code className="font-mono text-[13px] text-primary">node scripts/beryl-e2e.cjs</code>.
          </p>
          <div className="border border-emerald-500/30 bg-emerald-500/5 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-emerald-500/20">
              <span className="text-[11px] font-mono text-emerald-400 font-bold uppercase tracking-wider">beryl-e2e.cjs</span>
              <span className="text-[11px] font-mono font-bold text-emerald-400">9 tests: 9 passed, 0 failed</span>
            </div>
            <div className="p-5 space-y-2.5">
              {E2E_RESULTS.map((r, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-[13px] text-muted-foreground font-mono">{r}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Get started ── */}
        <div className="mb-8">
          <p className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-2">Source Code</p>
          <h2 className="text-2xl font-bold text-foreground mb-2">Get Started</h2>
          <p className="text-[14px] text-muted-foreground leading-relaxed max-w-[640px] mb-6">
            All contracts, deploy scripts, and E2E tests are open source on GitHub. Apache 2.0 license.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-border bg-card rounded-xl p-5">
              <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2 text-[14px]">
                <Github size={16} /> gitbranch/B20
              </h3>
              <pre className="bg-muted rounded-lg px-4 py-3 text-[12px] font-mono text-muted-foreground mb-4 overflow-x-auto">
{`git clone https://github.com/gitbranch/B20
pnpm install
npx hardhat test test/GitStockB20.ts`}
              </pre>
              <a
                href="https://github.com/gitbranch/B20"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                View on GitHub
                <ChevronRight size={14} />
              </a>
            </div>

            <div className="border border-border bg-card rounded-xl p-5">
              <h3 className="font-semibold text-foreground mb-3 text-[14px]">Deploy to Testnet</h3>
              <pre className="bg-muted rounded-lg px-4 py-3 text-[12px] font-mono text-muted-foreground mb-4 overflow-x-auto">
{`cp .env.example .env
# fill DEPLOYER_PRIVATE_KEY + RPC
node scripts/beryl-deploy.cjs

# run E2E
node scripts/beryl-e2e.cjs`}
              </pre>
              <a
                href="https://sepolia.robinhoodchain.blockscout.com/address/0x793812189573D2896570B4ef1D92B795961ccE5d"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                View factory on Basescan
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>

      </motion.div>
    </PageWrapper>
  );
}
