const BASE = import.meta.env.BASE_URL;

function IconExchange() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 3l4 4-4 4"/><path d="M20 7H4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h16"/>
    </svg>
  );
}
function IconBot() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="10" rx="2"/><path d="M12 11V7"/><circle cx="12" cy="5" r="2"/>
      <path d="M8 15h.01M12 15h.01M16 15h.01"/>
    </svg>
  );
}
function IconTeam() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}
function IconMic() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>
      <line x1="8" y1="22" x2="16" y2="22"/>
    </svg>
  );
}
function IconShield() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="m9 12 2 2 4-4"/>
    </svg>
  );
}
function GridBg() {
  return (
    <svg
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.07 }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#22D3EE" strokeWidth="0.8"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid)"/>
    </svg>
  );
}

const cards = [
  {
    icon: <IconExchange />,
    label: "CEX Listings",
    tag: "LIVE",
    tagColor: "#22C55E",
    tagBg: "rgba(34,197,94,0.15)",
    items: ["Gate Alpha", "KCEX", "WEEX"],
  },
  {
    icon: <IconBot />,
    label: "MCP Distribution",
    tag: "ACTIVE",
    tagColor: "#22D3EE",
    tagBg: "rgba(34,211,238,0.12)",
    items: ["Claude · Grok · Cursor", "ChatGPT · Kimi · more"],
  },
  {
    icon: <IconTeam />,
    label: "Team Transparency",
    tag: "5 MEMBERS",
    tagColor: "#A78BFA",
    tagBg: "rgba(167,139,250,0.12)",
    items: ["Project leader dox: LinkedIn", "Full team disclosure soon"],
  },
  {
    icon: <IconMic />,
    label: "Community AMA",
    tag: "NEXT WEEK",
    tagColor: "#FB923C",
    tagBg: "rgba(251,146,60,0.12)",
    items: ["Twitter Space AMA", "Open to all questions"],
  },
  {
    icon: <IconShield />,
    label: "Security Audit",
    tag: "IN PROGRESS",
    tagColor: "#FACC15",
    tagBg: "rgba(250,204,21,0.12)",
    items: ["GitVault + GitVaultFactory", "Full report published on complete"],
  },
];

export function CommunityUpdateCard() {
  return (
    <div
      id="community-update-card"
      style={{
        width: 1200,
        height: 630,
        background: "#060B18",
        display: "flex",
        flexDirection: "column",
        fontFamily: "system-ui, -apple-system, sans-serif",
        boxSizing: "border-box",
        overflow: "hidden",
        flexShrink: 0,
        position: "relative",
      }}
    >
      <GridBg />

      {/* glow top-left */}
      <div style={{
        position: "absolute", top: -120, left: -60,
        width: 420, height: 420,
        background: "radial-gradient(circle, rgba(34,211,238,0.12) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      {/* glow bottom-right */}
      <div style={{
        position: "absolute", bottom: -80, right: 60,
        width: 320, height: 320,
        background: "radial-gradient(circle, rgba(37,99,235,0.15) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      {/* top accent bar */}
      <div style={{ height: 3, background: "linear-gradient(90deg, #22D3EE 0%, #2563EB 50%, #22D3EE 100%)", flexShrink: 0, position: "relative" }} />

      <div style={{ flex: 1, display: "flex", padding: "28px 36px 24px", gap: 36, position: "relative", minHeight: 0 }}>

        {/* LEFT */}
        <div style={{ flex: "0 0 340px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            {/* logo + name */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
              <img
                src={`${BASE}gitbank-logo.png`}
                alt="GitBranch"
                style={{ width: 36, height: 36, borderRadius: 9, display: "block" }}
              />
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#F8FAFC", letterSpacing: "-0.3px" }}>GitBranch</div>
                <div style={{ fontSize: 10, color: "#22D3EE", fontWeight: 600, letterSpacing: "0.08em" }}>gitbranch.org</div>
              </div>
              <div style={{ marginLeft: "auto", background: "rgba(34,211,238,0.12)", border: "1px solid rgba(34,211,238,0.3)", borderRadius: 6, padding: "3px 9px" }}>
                <span style={{ fontSize: 9, fontWeight: 800, color: "#22D3EE", letterSpacing: "0.1em" }}>ROBINHOOD NETWORK</span>
              </div>
            </div>

            {/* headline */}
            <div style={{ fontSize: 11, fontWeight: 700, color: "#22D3EE", letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 10 }}>
              Community Update
            </div>
            <h1 style={{
              margin: "0 0 16px",
              fontSize: 46,
              fontWeight: 900,
              lineHeight: 1.0,
              letterSpacing: "-1.5px",
              color: "#F8FAFC",
            }}>
              Building<br />
              <span style={{
                background: "linear-gradient(90deg, #22D3EE, #2563EB)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}>
                Trust.
              </span>
              <br />
              Scaling<br />
              <span style={{
                background: "linear-gradient(90deg, #22D3EE, #2563EB)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}>
                Distribution.
              </span>
            </h1>

            <p style={{ margin: 0, fontSize: 13, color: "rgba(248,250,252,0.45)", lineHeight: 1.5 }}>
              Listings live. MCP adoption next.<br />Audit in progress.
            </p>
          </div>

          {/* bottom tag */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["#GITBANK", "#Base", "#AIxCrypto", "#MCP"].map(t => (
              <span key={t} style={{ fontSize: 10, color: "rgba(34,211,238,0.6)", fontWeight: 600 }}>{t}</span>
            ))}
          </div>
        </div>

        {/* RIGHT — 5 cards */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 9, justifyContent: "center" }}>
          {cards.map((c, i) => (
            <div
              key={i}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 10,
                padding: "11px 16px",
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              {/* icon box */}
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: "rgba(34,211,238,0.1)",
                border: "1px solid rgba(34,211,238,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                {c.icon}
              </div>

              {/* label + items */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#F8FAFC", marginBottom: 2 }}>{c.label}</div>
                <div style={{ fontSize: 10, color: "rgba(248,250,252,0.45)", lineHeight: 1.4 }}>
                  {c.items.join("  ·  ")}
                </div>
              </div>

              {/* tag */}
              <div style={{
                background: c.tagBg,
                border: `1px solid ${c.tagColor}33`,
                borderRadius: 5,
                padding: "2px 8px",
                flexShrink: 0,
              }}>
                <span style={{ fontSize: 9, fontWeight: 800, color: c.tagColor, letterSpacing: "0.08em" }}>{c.tag}</span>
              </div>

              {/* status dot */}
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.tagColor, flexShrink: 0, opacity: 0.8 }} />
            </div>
          ))}
        </div>

      </div>

      {/* bottom bar */}
      <div style={{
        height: 36, background: "rgba(255,255,255,0.03)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 36px",
        flexShrink: 0,
        position: "relative",
      }}>
        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", fontFamily: "ui-monospace, monospace" }}>
          GitVaultFactory · 0xAA0a4ff46733EBaE8E658642A1314f18980fc77B · Apache-2.0 · verified Basescan
        </span>
        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", fontFamily: "ui-monospace, monospace" }}>
          June 2026
        </span>
      </div>
    </div>
  );
}
