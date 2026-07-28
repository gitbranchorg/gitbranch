const BASE = import.meta.env.BASE_URL;

function IconShield() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>
  );
}
function IconZap() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  );
}
function IconVault() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2"/>
      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      <circle cx="12" cy="16" r="1"/>
    </svg>
  );
}
function IconArrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7"/>
    </svg>
  );
}
function IconGitHub() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="#6D28D9">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/>
    </svg>
  );
}
function IconBase() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="#2563EB">
      <circle cx="12" cy="12" r="10"/>
      <path d="M8 12a4 4 0 1 0 8 0" fill="white"/>
    </svg>
  );
}

const tools = [
  "check_vault_balance",
  "queue_deposit",
  "queue_withdrawal",
  "list_transactions",
  "get_project_budget",
  "list_vault_projects",
  "queue_bounty_assign",
  "get_rwa_portfolio",
];

const flowSteps = [
  { label: "Venice AI", sub: "local + private", color: "#7C3AED", bg: "#F3F0FF" },
  { label: "MCP Protocol", sub: "gitbranch.org/api/mcp", color: "#6D28D9", bg: "#EDE9FE" },
  { label: "GitBranch Server", sub: "8 tools", color: "#2563EB", bg: "#EFF6FF" },
  { label: "Robinhood Network Vault", sub: "on-chain", color: "#1D3FAA", bg: "#DBEAFE" },
];

const bullets = [
  { icon: <IconShield />, title: "Zero cloud logs", body: "Venice runs locally — your vault queries never leave your machine." },
  { icon: <IconZap />, title: "8 MCP tools ready", body: "Balance, deposit, withdraw, swap, bounty, and more." },
  { icon: <IconVault />, title: "Real on-chain exec", body: "Every queued command lands on Robinhood Network. Soul-bound to your GitHub ID." },
];

export function VeniceCard() {
  return (
    <div
      id="venice-card"
      style={{
        width: 1200, height: 630,
        background: "#F2F0F9",
        display: "flex",
        flexDirection: "column",
        fontFamily: "system-ui, -apple-system, sans-serif",
        boxSizing: "border-box",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <div style={{ height: 3, background: "linear-gradient(90deg, #7C3AED 0%, #2563EB 60%, #1D3FAA 100%)", flexShrink: 0 }} />

      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>

        {/* LEFT — 30% */}
        <div style={{
          width: 342,
          flexShrink: 0,
          borderRight: "1px solid #E2DDEE",
          background: "#F7F5FD",
          padding: "22px 26px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 0,
        }}>
          {/* Brand row */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <img src={`${BASE}gitbank-logo.png`} alt="GitBranch" style={{ width: 28, height: 28, borderRadius: 7, display: "block" }} />
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><line x1="12" y1="5" x2="12" y2="19"/></svg>
            {/* Venice "V" circle */}
            <div style={{ width: 28, height: 28, borderRadius: 7, background: "#6D28D9", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M4 4l8 16 8-16"/></svg>
            </div>
            <div style={{ background: "#EDE9FE", border: "1px solid #C4B5FD", borderRadius: 20, padding: "2px 9px", marginLeft: 2 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: "#6D28D9" }}>NOW LIVE</span>
            </div>
          </div>

          {/* Hero */}
          <h1 style={{ margin: "0 0 8px", fontSize: 30, fontWeight: 900, letterSpacing: "-0.8px", lineHeight: 1.1, color: "#1E1B4B" }}>
            Private AI.<br />
            On-chain vault.
          </h1>
          <p style={{ margin: "0 0 18px", fontSize: 12, color: "#6B7280", lineHeight: 1.5 }}>
            Control your GitVault from Venice AI via MCP. Queries stay local. Transactions settle on Robinhood Network.
          </p>

          {/* Bullets */}
          <div style={{ display: "flex", flexDirection: "column", gap: 11, flex: 1 }}>
            {bullets.map((b, i) => (
              <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div style={{ width: 24, height: 24, borderRadius: 6, background: "#EDE9FE", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {b.icon}
                </div>
                <div>
                  <p style={{ margin: "0 0 1px", fontSize: 11, fontWeight: 700, color: "#1E1B4B" }}>{b.title}</p>
                  <p style={{ margin: 0, fontSize: 10, color: "#6B7280", lineHeight: 1.4 }}>{b.body}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{ marginTop: 14, borderTop: "1px solid #E2DDEE", paddingTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 9, color: "#9CA3AF", fontFamily: "ui-monospace, monospace" }}>gitbranch.org/api/mcp</span>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <IconGitHub />
              <span style={{ fontSize: 9, color: "#6D28D9", fontFamily: "ui-monospace, monospace" }}>@gitbranchbot</span>
            </div>
          </div>
        </div>

        {/* RIGHT — 70% */}
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "18px 28px 18px 24px",
          gap: 14,
        }}>

          {/* FLOW — above desktop */}
          <div style={{ display: "flex", alignItems: "center", gap: 0, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "11px 18px" }}>
            {flowSteps.map((step, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", flex: 1 }}>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: i === 0 ? "flex-start" : "center" }}>
                  <div style={{ background: step.bg, border: `1px solid ${step.color}22`, borderRadius: 7, padding: "5px 10px", display: "inline-flex", alignItems: "center", gap: 5 }}>
                    {i === 0 && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#7C3AED" }} />}
                    {i === 2 && <IconGitHub />}
                    {i === 3 && <IconBase />}
                    <span style={{ fontSize: 11, fontWeight: 700, color: step.color }}>{step.label}</span>
                  </div>
                  <span style={{ fontSize: 9, color: "#9CA3AF", marginTop: 3, textAlign: i === 0 ? "left" : "center", fontFamily: "ui-monospace, monospace" }}>{step.sub}</span>
                </div>
                {i < 3 && (
                  <div style={{ flexShrink: 0, padding: "0 4px", marginBottom: 12 }}>
                    <IconArrow />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* DESKTOP VIDEO PLACEHOLDER */}
          <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 0 }}>
            {/* Browser chrome */}
            <div style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB", padding: "7px 12px", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <div style={{ display: "flex", gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#FCA5A5" }} />
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#FDE68A" }} />
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#A7F3D0" }} />
              </div>
              <div style={{ flex: 1, background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 5, padding: "3px 10px", display: "flex", alignItems: "center", gap: 6 }}>
                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span style={{ fontSize: 9, color: "#6B7280", fontFamily: "ui-monospace, monospace" }}>venice.ai</span>
              </div>
            </div>
            {/* Content area — placeholder */}
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #F7F5FD 0%, #EFF6FF 100%)", position: "relative" }}>
              {/* Venice chat mockup */}
              <div style={{ width: "88%", height: "85%", display: "flex", gap: 16 }}>
                {/* Sidebar */}
                <div style={{ width: 140, background: "#1E1B4B", borderRadius: 8, padding: "12px 10px", display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 4 }}>VENICE AI</div>
                  {["New Chat", "Vault Balance", "Bounty Setup", "Swap USDG"].map((item, i) => (
                    <div key={i} style={{ background: i === 1 ? "rgba(124,58,237,0.5)" : "rgba(255,255,255,0.05)", borderRadius: 5, padding: "5px 8px" }}>
                      <span style={{ fontSize: 9, color: i === 1 ? "#C4B5FD" : "rgba(255,255,255,0.45)" }}>{item}</span>
                    </div>
                  ))}
                  <div style={{ marginTop: "auto", borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 8, fontSize: 8, color: "rgba(255,255,255,0.25)", fontFamily: "ui-monospace, monospace" }}>local model</div>
                </div>
                {/* Chat area */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                  {/* User message */}
                  <div style={{ alignSelf: "flex-end", background: "#6D28D9", borderRadius: "10px 10px 2px 10px", padding: "8px 12px", maxWidth: "70%" }}>
                    <span style={{ fontSize: 10, color: "#fff" }}>Check my GitVault balance and show pending transactions</span>
                  </div>
                  {/* AI response */}
                  <div style={{ alignSelf: "flex-start", background: "#fff", border: "1px solid #E5E7EB", borderRadius: "2px 10px 10px 10px", padding: "10px 12px", maxWidth: "85%" }}>
                    <div style={{ fontSize: 9, color: "#7C3AED", fontWeight: 700, marginBottom: 5 }}>GitBranch MCP</div>
                    <div style={{ display: "flex", gap: 14 }}>
                      <div>
                        <div style={{ fontSize: 8, color: "#9CA3AF", marginBottom: 2 }}>USDG</div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "#111827" }}>245.00</div>
                      </div>
                      <div style={{ width: 1, background: "#F3F4F6" }} />
                      <div>
                        <div style={{ fontSize: 8, color: "#9CA3AF", marginBottom: 2 }}>WETH</div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "#111827" }}>0.089</div>
                      </div>
                      <div style={{ width: 1, background: "#F3F4F6" }} />
                      <div>
                        <div style={{ fontSize: 8, color: "#9CA3AF", marginBottom: 2 }}>Vault</div>
                        <div style={{ fontSize: 9, fontWeight: 700, color: "#2563EB", marginTop: 3, fontFamily: "ui-monospace, monospace" }}>0x70Bf...7495</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 6, fontSize: 9, color: "#6B7280" }}>1 pending tx — deposit 50 USDG awaiting GitHub comment signature</div>
                  </div>
                  {/* Input bar */}
                  <div style={{ marginTop: "auto", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, padding: "7px 12px", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 9, color: "#9CA3AF", flex: 1 }}>Ask anything about your vault...</span>
                    <div style={{ width: 20, height: 20, borderRadius: 5, background: "#6D28D9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* TOOLS GRID — below desktop */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "10px 16px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "#9CA3AF", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>MCP Tools</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {tools.map((tool, i) => (
                <div key={i} style={{ background: "#F3F0FF", border: "1px solid #DDD6FE", borderRadius: 5, padding: "3px 8px", display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#7C3AED" }} />
                  <span style={{ fontSize: 9, color: "#5B21B6", fontFamily: "ui-monospace, monospace" }}>{tool}</span>
                </div>
              ))}
              <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 5, padding: "3px 8px" }}>
                <span style={{ fontSize: 9, color: "#9CA3AF", fontFamily: "ui-monospace, monospace" }}>Apache-2.0 · Robinhood Network</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
