import { useRef, useState, useEffect } from "react";
import { toPng } from "html-to-image";
import { GitVaultCard } from "./components/GitVaultCard";
import { CommunityUpdateCard } from "./components/CommunityUpdateCard";
import { VeniceCard } from "./components/VeniceCard";
import { PluginCard } from "./components/PluginCard";

const CARDS = [
  { id: "community", label: "Community Update", filename: "gitbank-community-update.png", component: <CommunityUpdateCard /> },
  { id: "gitvault", label: "GitVault Security", filename: "gitvault-security-card.png", component: <GitVaultCard /> },
  { id: "venice", label: "Venice AI", filename: "gitbank-venice-ann.png", component: <VeniceCard /> },
  { id: "plugin", label: "Plugin", filename: "gitbank-plugin-ann.png", component: <PluginCard /> },
];

export default function App() {
  const cardRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const isVenice = window.location.pathname.includes("venicegraph");
  const isPlugin = window.location.pathname.includes("plugingraph");
  const [active, setActive] = useState(isPlugin ? 3 : isVenice ? 2 : 0);

  useEffect(() => {
    function updateScale() {
      if (!wrapperRef.current) return;
      const w = wrapperRef.current.clientWidth;
      setScale(Math.min(1, w / 1200));
    }
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (wrapperRef.current) ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, []);

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, { width: 1200, height: 630, pixelRatio: 2 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = CARDS[active].filename;
      a.click();
    } finally {
      setDownloading(false);
    }
  }

  const current = CARDS[active];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#060B18",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 20,
      padding: "40px 24px",
      fontFamily: "system-ui, -apple-system, sans-serif",
    }}>
      {/* tab switcher */}
      {!isVenice && !isPlugin && <div style={{ display: "flex", gap: 6, background: "rgba(255,255,255,0.05)", borderRadius: 10, padding: 4 }}>
        {CARDS.map((c, i) => (
          <button
            key={c.id}
            onClick={() => setActive(i)}
            style={{
              padding: "7px 18px",
              borderRadius: 7,
              border: "none",
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 600,
              background: active === i ? "#22D3EE" : "transparent",
              color: active === i ? "#060B18" : "rgba(255,255,255,0.4)",
              transition: "all 0.15s",
            }}
          >
            {c.label}
          </button>
        ))}
      </div>}

      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.2)" }}>1200 x 630px</div>

      {/* card preview */}
      <div
        ref={wrapperRef}
        style={{
          width: "100%",
          maxWidth: 1200,
          height: 630 * scale,
          position: "relative",
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: "0 25px 60px rgba(0,0,0,0.7)",
          flexShrink: 0,
        }}
      >
        <div style={{
          width: 1200,
          height: 630,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
          position: "absolute",
          top: 0,
          left: 0,
        }}>
          <div ref={cardRef}>
            {current.component}
          </div>
        </div>
      </div>

      {/* download button */}
      <button
        onClick={handleDownload}
        disabled={downloading}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          background: downloading ? "#0E7490" : "#22D3EE",
          color: "#060B18",
          border: "none",
          borderRadius: 8,
          padding: "10px 24px",
          fontSize: 13,
          fontWeight: 700,
          cursor: downloading ? "default" : "pointer",
          opacity: downloading ? 0.7 : 1,
          transition: "background 0.15s",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        {downloading ? "Exporting..." : `Download PNG — ${current.label}`}
      </button>
    </div>
  );
}
