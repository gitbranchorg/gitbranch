const W = 1280;
const H = 720;
const HDR = 48;
const STATS = 58;
const BTM = 38;
const GRID_H = H - HDR - STATS - BTM;
const COL_W = Math.floor(W / 5);

function PixelGrid({ rows, cols, color, opacity = 1 }: { rows: number; cols: number; color: string; opacity?: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 4px)`, gap: "3px", opacity }}>
      {Array.from({ length: rows * cols }).map((_, i) => (
        <span key={i} style={{ width: 4, height: 4, background: color, opacity: 0.12 + (i % 5) * 0.018 }} />
      ))}
    </div>
  );
}

function StatBox({ num, label, color }: { num: string; label: string; color: string }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRight: "1px solid #e5e7eb", gap: 1 }}>
      <span style={{ fontFamily: "'Courier New', monospace", fontSize: 28, fontWeight: 900, color, lineHeight: 1, letterSpacing: -1 }}>{num}</span>
      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1.2, color: "#9ca3af", textTransform: "uppercase" }}>{label}</span>
    </div>
  );
}

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <span style={{ fontSize: 9, fontWeight: 700, background: color + "1a", color, padding: "2px 6px", letterSpacing: 0.3, whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

function CmdBox({ lines, hiColor }: { lines: string[]; hiColor: string }) {
  return (
    <div style={{ background: "#0f172a", borderRadius: 3, padding: "8px 10px", display: "flex", flexDirection: "column" }}>
      {lines.map((line, i) => (
        <span key={i} style={{
          fontFamily: "'Courier New', monospace", fontSize: 9, lineHeight: "15px",
          whiteSpace: "nowrap",
          color: line === "" ? "transparent"
            : line.startsWith("#") ? "#475569"
            : line.startsWith(">") ? hiColor
            : "#cbd5e1",
        }}>
          {line === "" ? "." : line}
        </span>
      ))}
    </div>
  );
}

const COLS = [
  {
    title: "gitStock RWA", color: "#2563eb", hiColor: "#60a5fa",
    logo: "/ondo-logo.png", logoH: 20, logoFilter: "brightness(0)",
    pills: ["Pyth Oracle", "Soul-bound", "ERC-20"],
    points: ["548 stocks, ETFs, commodities", "gitSPCX minted on Base", "3 receipt tokens per trade", "Zero broker account needed"],
    cmd: ["# GitHub Issue", "> @gitbranchbot buy NVDA $100", "gitUSDC burned: $100", "gitNVDA minted: 0.476", "gitUSDCsol: Solana receipt"],
  },
  {
    title: "Cross-Chain", color: "#7c3aed", hiColor: "#a78bfa",
    logo: "/phantom-logo.png", logoH: 24,
    pills: ["CCTP V2", "Jupiter RFQ", "SimpleSwap"],
    points: ["USDG leaves Base vault", "CCTP V2 bridges to Solana", "Jupiter RFQ buys Ondo GM", "gitSPCX minted back on Base"],
    cmd: ["# 6-layer flow", "> Base + CCTP + Solana", "> Pyth + Ondo + Jupiter", "Round-trip: ~15s", "SPCX buy+sell proved"],
  },
  {
    title: "Security Proof", color: "#dc2626", hiColor: "#f87171",
    bigNum: "$0", bigSub: "Drained",
    pills: ["2-Sig Model", "Key Published"],
    points: ["Private key live 2+ weeks", "Announced publicly", "Vault + relayer both required", "Two independent systems"],
    cmd: ["# Attack surface", "> steal key = 1 of 2 sigs", "> drain = need both", "jaredFromSubway: blocked", "approve() exploit: N/A"],
  },
  {
    title: "x402 Payments", color: "#059669", hiColor: "#34d399",
    logo: "/logo-exa.png", logoH: 15,
    pills: ["EIP-3009", "HTTP 402", "Mainnet"],
    points: ["Agent hits paywalled API", "Reads HTTP 402 response", "Signs EIP-3009 from vault", "2s settlement on Base"],
    cmd: ["# Agent auto-pay", "> @gitbranchbot x402-pay", "> api.exa.ai 0.01 USDG", "Status: 402 -> 200 OK", "Confirmed live mainnet"],
  },
  {
    title: "MCP Agents", color: "#7c3aed", hiColor: "#a78bfa",
    pills: ["15 Tools", "9 Assistants"],
    points: ["Claude, Cursor, Grok, Gemini", "VSCode, Kimi, WatsonX", "ChatGPT, Hermes", "Vault + stock + bounty tools"],
    cmd: ["# Inside your editor", "> check vault balance", "> buy TSLA $50", "> assign bounty #42", "No terminal. No wallet."],
  },
];

export default function GraphRecapPage() {
  return (
    <div style={{ width: "100vw", minHeight: "100vh", background: "#d1d5db", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: "#fff", boxShadow: "0 8px 40px rgba(0,0,0,0.18)", overflow: "hidden" }}>

        {/* HEADER */}
        <div style={{ height: HDR, borderBottom: "1px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src="/gitbank-cat-logo.png" alt="GitBranch" style={{ width: 24, height: 24, objectFit: "contain" }} />
            <span style={{ fontWeight: 800, fontSize: 12, letterSpacing: 1, color: "#0f172a" }}>GITBANK</span>
            <span style={{ fontSize: 9, fontWeight: 700, background: "#2563eb", color: "#fff", padding: "2px 8px", letterSpacing: 1.5 }}>MONTH 2 RECAP</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <PixelGrid rows={2} cols={18} color="#2563eb" />
            <img src="/base-logo.png" alt="Base" style={{ height: 13, objectFit: "contain", opacity: 0.75 }} />
            <span style={{ fontSize: 9, color: "#9ca3af", fontFamily: "monospace" }}>June 2026</span>
          </div>
        </div>

        {/* STATS */}
        <div style={{ height: STATS, borderBottom: "1px solid #e5e7eb", display: "flex", flexShrink: 0 }}>
          <StatBox num="548" label="RWA Stocks"   color="#2563eb" />
          <StatBox num="9"   label="AI Agents"    color="#7c3aed" />
          <StatBox num="4"   label="Contracts"    color="#059669" />
          <StatBox num="0"   label="User Gas"     color="#dc2626" />
          <StatBox num="2"   label="Sig Required" color="#d97706" />
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <img src="/base-b20-logo.png" alt="B20" style={{ height: 22, objectFit: "contain" }} />
            <div>
              <div style={{ fontSize: 9, fontWeight: 800, color: "#d97706", letterSpacing: 1.2, textTransform: "uppercase" }}>B20 Ready</div>
              <div style={{ fontSize: 8, color: "#9ca3af" }}>12/12 tests pass</div>
            </div>
          </div>
        </div>

        {/* 5-COLUMN GRID */}
        <div style={{ height: GRID_H, display: "flex", borderBottom: "1px solid #e5e7eb", flexShrink: 0, overflow: "hidden" }}>
          {COLS.map(col => (
            <div key={col.title} style={{ width: COL_W, borderRight: "1px solid #e5e7eb", display: "flex", flexDirection: "column", overflow: "hidden" }}>

              {/* ZONE 1 — fixed 220px: title + logo/bigNum + pills + bullets */}
              <div style={{ height: 220, padding: "10px 11px 0", display: "flex", flexDirection: "column", gap: 5, flexShrink: 0, overflow: "hidden" }}>

                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 7, height: 7, background: col.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: 2, color: col.color, textTransform: "uppercase" }}>{col.title}</span>
                </div>

                {"logo" in col && col.logo && (
                  <img src={col.logo} alt={col.title} style={{ height: col.logoH, maxWidth: 64, objectFit: "contain", filter: (col as any).logoFilter }} />
                )}
                {"bigNum" in col && col.bigNum && (
                  <div>
                    <span style={{ fontFamily: "'Courier New', monospace", fontSize: 34, fontWeight: 900, color: col.color, letterSpacing: -2, lineHeight: 1 }}>{col.bigNum}</span>
                    {"bigSub" in col && col.bigSub && <div style={{ fontSize: 9, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: 1 }}>{col.bigSub}</div>}
                  </div>
                )}

                <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                  {col.pills.map(p => <Pill key={p} label={p} color={col.color} />)}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {col.points.map(pt => (
                    <div key={pt} style={{ display: "flex", gap: 5, alignItems: "flex-start" }}>
                      <span style={{ width: 4, height: 4, background: col.color, flexShrink: 0, marginTop: 4 }} />
                      <span style={{ fontSize: 10, color: "#374151", lineHeight: 1.35 }}>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ZONE 2 — fixed 102px: cmd box, same Y on all columns */}
              <div style={{ height: 102, padding: "0 11px 0", flexShrink: 0, display: "flex", alignItems: "flex-start" }}>
                <div style={{ width: "100%" }}>
                  <CmdBox lines={col.cmd} hiColor={col.hiColor} />
                </div>
              </div>

              {/* ZONE 3 — flex: pixel art fills rest */}
              <div style={{ flex: 1, overflow: "hidden", background: `${col.color}06`, padding: "4px 4px 4px", display: "flex", alignItems: "flex-start" }}>
                <PixelGrid rows={30} cols={38} color={col.color} opacity={0.85} />
              </div>

            </div>
          ))}
        </div>

        {/* BOTTOM BAR */}
        <div style={{ height: BTM, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", flexShrink: 0 }}>
          <div style={{ display: "flex", gap: 5 }}>
            {([["CCTP","#2563eb"],["Jupiter","#7c3aed"],["Pyth","#d97706"],["Ondo","#059669"],["Clanker","#dc2626"],["Binance W3","#f59e0b"]] as [string,string][]).map(([n, c]) => (
              <span key={n} style={{ fontSize: 8, fontWeight: 700, color: c, background: c + "16", padding: "2px 7px", letterSpacing: 0.4 }}>{n}</span>
            ))}
          </div>
          <PixelGrid rows={1} cols={30} color="#2563eb" />
        </div>

      </div>
    </div>
  );
}
