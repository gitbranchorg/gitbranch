import FeaturePage from "./_template";
import { Layers } from "lucide-react";
import { StockCat } from "@/components/mascots";

function RwaDiagram() {
  const ac = "#f59e0b";
  return (
    <svg width="260" height="66" viewBox="0 0 260 66" fill="none" aria-hidden style={{imageRendering:"pixelated"}}>
      <rect x="4"   y="21" width="44" height="24" rx="2" fill="#f59e0b11" stroke={ac} strokeWidth="0.75"/>
      <text x="26"  y="30" fontSize="6" fontFamily="'Courier New',monospace" fontWeight="bold" fill={ac} textAnchor="middle">USDG</text>
      <text x="26"  y="39" fontSize="5.5" fontFamily="'Courier New',monospace" fill={ac} textAnchor="middle" opacity="0.75">VAULT</text>
      <rect x="48"  y="32.25" width="4" height="1.5" fill={ac} fillOpacity="0.45"/>
      <polygon points="52,30 52,36 56,33" fill={ac} fillOpacity="0.5"/>
      <rect x="56"  y="21" width="44" height="24" rx="2" fill="#f59e0b11" stroke={ac} strokeWidth="0.75"/>
      <text x="78"  y="30" fontSize="6" fontFamily="'Courier New',monospace" fontWeight="bold" fill={ac} textAnchor="middle">0x SWAP</text>
      <text x="78"  y="39" fontSize="5.5" fontFamily="'Courier New',monospace" fill={ac} textAnchor="middle" opacity="0.75">RFQ</text>
      <rect x="100" y="32.25" width="4" height="1.5" fill={ac} fillOpacity="0.45"/>
      <polygon points="104,30 104,36 108,33" fill={ac} fillOpacity="0.5"/>
      <rect x="108" y="21" width="44" height="24" rx="2" fill="#f59e0b11" stroke={ac} strokeWidth="0.75"/>
      <text x="130" y="30" fontSize="6" fontFamily="'Courier New',monospace" fontWeight="bold" fill={ac} textAnchor="middle">RH STOCK</text>
      <text x="130" y="39" fontSize="5.5" fontFamily="'Courier New',monospace" fill={ac} textAnchor="middle" opacity="0.75">ERC-20</text>
      <rect x="152" y="32.25" width="4" height="1.5" fill={ac} fillOpacity="0.45"/>
      <polygon points="156,30 156,36 160,33" fill={ac} fillOpacity="0.5"/>
      <rect x="160" y="21" width="44" height="24" rx="2" fill="#f59e0b11" stroke={ac} strokeWidth="0.75"/>
      <text x="182" y="30" fontSize="6" fontFamily="'Courier New',monospace" fontWeight="bold" fill={ac} textAnchor="middle">gitSTOCK</text>
      <text x="182" y="39" fontSize="5.5" fontFamily="'Courier New',monospace" fill={ac} textAnchor="middle" opacity="0.75">RECEIPT</text>
      <rect x="204" y="32.25" width="4" height="1.5" fill={ac} fillOpacity="0.45"/>
      <polygon points="208,30 208,36 212,33" fill={ac} fillOpacity="0.5"/>
      <rect x="212" y="21" width="44" height="24" rx="2" fill="#f59e0b11" stroke={ac} strokeWidth="0.75"/>
      <text x="234" y="30" fontSize="6" fontFamily="'Courier New',monospace" fontWeight="bold" fill={ac} textAnchor="middle">SOUL</text>
      <text x="234" y="39" fontSize="5.5" fontFamily="'Courier New',monospace" fill={ac} textAnchor="middle" opacity="0.75">BOUND</text>
    </svg>
  );
}

export default function RwaPage() {
  return (
    <FeaturePage
      data={{
        status: "LIVE",
        accent: "#f59e0b",
        title: "RWA Layer",
        tagline: "Tokenized real-world assets on Robinhood Network",
        icon: <Layers size={28} />,
        mascot: <StockCat />,
        heroDiagram: <RwaDiagram />,
        description:
          "gitStock lets you buy and hold tokenized equity positions via GitHub comments. USDG in your GitVault swaps directly to canonical Robinhood Network stock tokens via 0x RFQ, and a soul-bound GitStockToken is minted as a proof-of-custody receipt — all in one on-chain transaction.",
        features: [
          {
            title: "GitStockToken",
            live: true,
            desc: "Soul-bound ERC-20 receipt token on Robinhood Network. One contract per ticker (gitNVDA, gitAAPL…) shared across all users. Non-transferable, non-approvable — a position receipt, not a traded asset.",
          },
          {
            title: "GitStockFactory",
            live: true,
            desc: "Factory contract on Robinhood Network (0x01526e…). Deploys one GitStockToken per ticker via deployStock(). Only the GitBranch relayer can mint; only the deployer can register new tickers.",
          },
          {
            title: "0x RFQ Swap",
            live: true,
            desc: "The 0x Protocol v2 RFQ engine finds the best price for USDG → stock or stock → USDG on Robinhood Network. No bridges, no wrapped tokens — single-chain atomic swap inside your GitVault.",
          },
          {
            title: "GitVault integration",
            live: true,
            desc: "Swaps execute via gitSwap() inside your non-custodial GitVault contract. The vault holds your real Robinhood Network ERC-20 stock tokens. You authorize every trade with a GitHub comment.",
          },
          {
            title: "gitStock portfolio view",
            live: true,
            desc: "Query all your gitStock holdings, live prices from Pyth Hermes, P&L, and cost basis. Available via @gitbranchbot rwa portfolio and the MCP get_rwa_portfolio tool.",
          },
          {
            title: "96 tickers at launch",
            live: true,
            desc: "All 96 officially tradable Robinhood Chain ERC-20 stock tokens are registered — NVDA, AAPL, TSLA, MSFT, GOOGL, META, AMZN, SPY, QQQ and more. Prices via Pyth Hermes REST.",
          },
        ],
        steps: [
          {
            step: "01",
            title: "Browse stocks",
            desc: "@gitbranchbot list stocks returns all 96 available tickers with names and contract addresses on Robinhood Network.",
          },
          {
            step: "02",
            title: "Buy shares",
            desc: "@gitbranchbot buy NVDA 100 USDG. Your GitVault swaps 100 USDG → RH NVDA tokens via 0x RFQ in a single on-chain transaction.",
          },
          {
            step: "03",
            title: "Hold position",
            desc: "A soul-bound GitStockToken (gitNVDA) is minted as your receipt. Your vault holds the underlying Robinhood Network ERC-20 stock token.",
          },
          {
            step: "04",
            title: "Sell",
            desc: "@gitbranchbot sell NVDA burns your gitNVDA receipt and swaps RH NVDA → USDG back into your vault. No bridges or delays.",
          },
        ],
        commands: [
          {
            cmd: "@gitbranchbot list stocks",
            desc: "List all 96 available tokenized equities with their gitStock symbol and Robinhood Network contract address.",
            output: "Available: NVDA (gitNVDA), AAPL (gitAAPL), TSLA (gitTSLA), MSFT (gitMSFT)…",
          },
          {
            cmd: "@gitbranchbot price NVDA",
            desc: "Get the current USD price for NVDA from the Pyth Hermes oracle.",
            output: "NVDA: $274.25 USD (Pyth Hermes, Robinhood Network)",
          },
          {
            cmd: "@gitbranchbot buy NVDA 100 USDG",
            desc: "Buy NVDA with 100 USDG from your vault. 0x RFQ quotes the best price; gitSwap executes atomically on-chain.",
          },
          {
            cmd: "@gitbranchbot sell NVDA",
            desc: "Sell your full NVDA position back to USDG. Burns gitNVDA receipt; USDG lands back in your vault.",
          },
          {
            cmd: "@gitbranchbot rwa portfolio",
            desc: "View all your gitStock holdings, live prices, P&L, and cost basis.",
          },
        ],
        architecture: [
          {
            layer: "GitStockFactory (Robinhood Network)",
            what: "Deployed at 0x01526e…, tracks ticker → contract address",
            why: "Single factory for all gitStock tokens on Robinhood Network. Each ticker is a minimal ERC-20 clone. Deployer-gated registration, relayer-gated minting.",
          },
          {
            layer: "GitStockToken (Robinhood Network)",
            what: "Soul-bound ERC-20 receipt, 18 decimals, per-ticker",
            why: "Minted by the relayer after a confirmed on-chain buy swap. Burns on sell. Non-transferable. Your gitStock balance mirrors exactly what your GitVault holds.",
          },
          {
            layer: "0x Protocol v2 RFQ (chainId 4663)",
            what: "Best-price USDG ↔ RH stock token swap quote",
            why: "0x RFQ routes against all Robinhood Network liquidity to give a guaranteed minimum output amount. Slippage is set at 0.5%; combined with the 0.25% platform fee the total cost is explicit before every trade.",
          },
          {
            layer: "GitVault gitSwap()",
            what: "Atomic vault-internal swap execution",
            why: "Your vault holds all real assets. gitSwap() verifies both ECDSA signatures, charges the 0.25% fee, then calls the 0x settlement contract via Permit2. The stock token lands in your vault in the same transaction.",
          },
          {
            layer: "Pyth Hermes REST",
            what: "Live USD price feeds for all 96 tickers",
            why: "Pyth Hermes REST API provides low-latency prices without requiring an on-chain oracle call. Used for portfolio valuation, P&L calculations, and the price command.",
          },
        ],
        faq: [
          {
            q: "Is this live now?",
            a: "Yes. GitVaults, GitStockFactory, and the 0x swap integration are all deployed and active on Robinhood Network (chain ID 4663). All 96 tickers are available.",
          },
          {
            q: "How many tickers are supported?",
            a: "96 Robinhood Chain ERC-20 stock tokens are registered at launch: NVDA, AAPL, TSLA, MSFT, GOOGL, AMZN, META, NFLX, AMD, COIN, SPY, QQQ, and 84 more.",
          },
          {
            q: "Is there a minimum purchase?",
            a: "Practical minimum is around $1 USDG — limited by 0x RFQ liquidity for very small trades. The 0.25% fee applies to all buys and sells.",
          },
          {
            q: "Do I receive dividends?",
            a: "Robinhood Network stock tokens use an accumulating model: dividends from the underlying equity are reflected in the token's net asset value. The token price rises to include reinvested dividends — you do not receive a separate cash payment.",
          },
          {
            q: "What happens during a stock split?",
            a: "GitBranch applies an on-chain position adjustment when corporate events occur. Your gitStock token amount is multiplied by the split ratio, the price feed adjusts inversely, and your cost basis and P&L remain unchanged.",
          },
          {
            q: "Is this non-custodial?",
            a: "Yes. Your GitHub ID is the sole authorization key for all token movements. Every buy and sell requires your explicit GitHub comment. The relayer handles on-chain execution but access control is entirely yours.",
          },
        ],
      }}
    />
  );
}
