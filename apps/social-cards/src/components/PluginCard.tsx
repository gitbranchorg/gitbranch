const BASE = import.meta.env.BASE_URL;

const AI_PLATFORMS = [
  { name: "Claude", file: "claude.png", bg: "#FFF8F5", border: "#FFD5BB", logoBg: "#FFFFFF" },
  { name: "ChatGPT", file: "chatgpt.png", bg: "#1A1A1A", border: "#2E2E2E", logoBg: "#111", dark: true },
  { name: "Gemini", file: "gemini.png", bg: "#F4F7FF", border: "#C9D8FF", logoBg: "#FFFFFF" },
  { name: "Venice", file: "venice.png", bg: "#111118", border: "#25253A", logoBg: "#0A0A12", dark: true },
  { name: "Cursor", file: "cursor.png", bg: "#0C0C0C", border: "#222", logoBg: "#111", dark: true },
  { name: "Kimi", file: "kimi.png", bg: "#090912", border: "#1A1A2A", logoBg: "#0D0D1A", dark: true },
  { name: "IBM watsonx", file: "ibm.png", bg: "#EEF3FF", border: "#C2D2FF", logoBg: "#FFFFFF" },
  { name: "GitHub", file: "github.png", bg: "#0D1117", border: "#21262D", logoBg: "#161B22", dark: true },
];

const MCP_TOOLS = [
  "get_vault_balance",
  "request_deposit",
  "request_withdraw",
  "request_swap",
  "request_transfer",
  "request_buy_stock",
  "request_sell_stock",
  "get_rwa_portfolio",
  "list_stocks",
  "get_stock_price",
  "request_assign_bounty",
  "request_launch_token",
  "get_transactions",
  "get_project_status",
  "list_repos",
  "check_pending",
];

function IconZap() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
function IconGas() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 22V8l9-6 9 6v14" />
      <path d="M9 22V12h6v10" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

export function PluginCard() {
  return (
    <div style={{
      width: 1200,
      height: 630,
      background: "#FFFFFF",
      display: "flex",
      fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      overflow: "hidden",
      position: "relative",
    }}>

      {/* top gradient bar */}
      <div style={{
        position: "absolute",
        top: 0, left: 0, right: 0,
        height: 3,
        background: "linear-gradient(90deg, #2563EB 0%, #7C3AED 50%, #06B6D4 100%)",
      }} />

      {/* ── LEFT COLUMN ─────────────────────────────────── */}
      <div style={{
        width: 420,
        flexShrink: 0,
        padding: "44px 38px 38px 44px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        borderRight: "1px solid #EBEBEB",
        background: "#FAFBFC",
      }}>
        <div>
          {/* logo + wordmark */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 30 }}>
            <img
              src={`${BASE}logos/gitbank.png`}
              width={38} height={38}
              style={{ borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
            />
            <span style={{ fontSize: 16, fontWeight: 700, color: "#111", letterSpacing: "-0.3px" }}>
              gitbank
            </span>
          </div>

          {/* label */}
          <div style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#2563EB",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            marginBottom: 14,
          }}>
            GitBranch Plugin
          </div>

          {/* headline */}
          <div style={{
            fontSize: 48,
            fontWeight: 800,
            color: "#0A0A0A",
            lineHeight: 1.08,
            letterSpacing: "-1.8px",
            marginBottom: 20,
          }}>
            Works with<br />
            <span style={{
              background: "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>any AI</span>
          </div>

          {/* description */}
          <div style={{
            fontSize: 14.5,
            color: "#4B5563",
            lineHeight: 1.65,
            marginBottom: 30,
          }}>
            Add one URL to your AI assistant.<br />
            Control your Web3 vault with no wallet popup, no gas, no setup.
          </div>

          {/* bullets with SVG icons */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { Icon: IconZap, text: "16 live MCP tools" },
              { Icon: IconShield, text: "GitHub 2FA confirms all writes" },
              { Icon: IconGas, text: "GitBranch pays all gas" },
            ].map(({ Icon, text }) => (
              <div key={text} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  width: 30, height: 30,
                  background: "#EEF2FF",
                  borderRadius: 8,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                  border: "1px solid #C7D2FE",
                }}>
                  <Icon />
                </div>
                <span style={{ fontSize: 14, color: "#374151", fontWeight: 500 }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* URL pill */}
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          background: "#EEF2FF",
          border: "1px solid #C7D2FE",
          borderRadius: 9,
          padding: "9px 16px",
          alignSelf: "flex-start",
        }}>
          <IconGlobe />
          <span style={{ fontSize: 13, fontWeight: 600, color: "#2563EB" }}>
            gitbankio.github.io/plugin
          </span>
        </div>
      </div>

      {/* ── RIGHT COLUMN ────────────────────────────────── */}
      <div style={{
        flex: 1,
        padding: "34px 40px 30px 34px",
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}>

        {/* header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: "#9CA3AF",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}>Compatible with any AI assistant</div>
          <div style={{ fontSize: 10.5, color: "#D1D5DB", fontWeight: 500 }}>
            + Claude Desktop, LibreChat, Windsurf, Zed...
          </div>
        </div>

        {/* 4x2 logo grid — premium cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 10,
        }}>
          {AI_PLATFORMS.map(({ name, file, bg, border, dark }) => (
            <div key={name} style={{
              background: bg,
              border: `1px solid ${border}`,
              borderRadius: 14,
              padding: "16px 10px 12px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 9,
              height: 90,
              justifyContent: "center",
              boxShadow: dark
                ? "inset 0 1px 0 rgba(255,255,255,0.05)"
                : "0 1px 3px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.9)",
              position: "relative",
              overflow: "hidden",
            }}>
              {/* subtle inner glow for light cards */}
              {!dark && (
                <div style={{
                  position: "absolute",
                  inset: 0,
                  background: "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.9) 0%, transparent 70%)",
                  pointerEvents: "none",
                }} />
              )}
              <div style={{
                width: 42, height: 42,
                borderRadius: 10,
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                position: "relative",
              }}>
                <img
                  src={`${BASE}logos/${file}`}
                  width={42} height={42}
                  style={{ objectFit: "cover", display: "block" }}
                />
              </div>
              <span style={{
                fontSize: 10,
                fontWeight: 600,
                color: dark ? "rgba(255,255,255,0.7)" : "#374151",
                textAlign: "center",
                lineHeight: 1.3,
                position: "relative",
              }}>{name}</span>
            </div>
          ))}
        </div>

        {/* MCP tools strip */}
        <div>
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#9CA3AF",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            marginBottom: 8,
          }}>16 live tools</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {MCP_TOOLS.map((tool) => (
              <div key={tool} style={{
                background: "#F3F4F6",
                border: "1px solid #E5E7EB",
                borderRadius: 5,
                padding: "3px 9px",
                fontSize: 10,
                fontWeight: 500,
                color: "#374151",
                fontFamily: "'SF Mono', 'Fira Code', ui-monospace, monospace",
                whiteSpace: "nowrap",
              }}>{tool}</div>
            ))}
          </div>
        </div>

        {/* bottom bar */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "auto",
          paddingTop: 12,
          borderTop: "1px solid #F0F0F0",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{
              width: 7, height: 7,
              borderRadius: "50%",
              background: "#22C55E",
              boxShadow: "0 0 0 2px rgba(34,197,94,0.2)",
            }} />
            <span style={{ fontSize: 11, color: "#6B7280", fontWeight: 500 }}>
              MCP endpoint live at gitbranch.org/api/mcp
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <img
              src={`${BASE}logos/gitbank.png`}
              width={18} height={18}
              style={{ borderRadius: "50%", objectFit: "cover" }}
            />
            <span style={{ fontSize: 11, color: "#9CA3AF", fontWeight: 600 }}>gitbranch.org</span>
          </div>
        </div>
      </div>
    </div>
  );
}
