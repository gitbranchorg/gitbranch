import { Router, type IRouter } from "express";
import { readFileSync } from "fs";
import { parse } from "yaml";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const router: IRouter = Router();

const __dir = dirname(fileURLToPath(import.meta.url));
const specPath = resolve(__dir, "../../../lib/api-spec/openapi.yaml");

let cachedSpec: unknown = null;

function getSpec(): unknown {
  if (!cachedSpec) {
    const raw = readFileSync(specPath, "utf8");
    cachedSpec = parse(raw);
  }
  return cachedSpec;
}

router.get("/openapi.json", (_req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.json(getSpec());
});

// GPT-optimized spec for ChatGPT Actions — minimal, no session auth, Bearer only
const GPT_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "GitBranch API",
    description: "GitBranch — Web3 IssueOps platform. Vault balances, gitStock portfolio, and live stock prices.",
    version: "1.0.0",
  },
  servers: [{ url: "https://gitbranch.org" }],
  security: [{ BearerAuth: [] }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Your GitBranch API key. Generate one at gitbranch.org/app/settings.",
      },
    },
  },
  paths: {
    "/api/rwa/stocks": {
      get: {
        operationId: "listStocks",
        summary: "List all available Ondo tokenized stocks (548 tickers)",
        description: "Returns all supported gitStock tickers from Ondo Finance. No auth required.",
        security: [],
        responses: {
          "200": {
            description: "Array of stock tickers with name, ISIN, and contract info",
            content: { "application/json": { schema: { type: "array", items: { type: "object" } } } },
          },
        },
      },
    },
    "/api/rwa/price/{ticker}": {
      get: {
        operationId: "getStockPrice",
        summary: "Get live USD price for a stock ticker from Pyth oracle",
        description: "Returns real-time price from Pyth. Available for major US equities (NVDA, AAPL, TSLA, SPY, etc.). 400 for unsupported tickers.",
        security: [],
        parameters: [
          {
            name: "ticker",
            in: "path",
            required: true,
            description: "Stock ticker symbol e.g. NVDA, AAPL, TSLA, SPY, QQQ",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Live price data",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ticker: { type: "string" },
                    priceUsd: { type: "number" },
                    timestamp: { type: "string" },
                  },
                },
              },
            },
          },
          "400": { description: "Unknown ticker or no Pyth feed" },
        },
      },
    },
    "/api/vault/balance": {
      get: {
        operationId: "getVaultBalance",
        summary: "Get vault WETH and USDG balances for the authenticated user",
        description: "Returns the GitBranchVault soul-bound on-chain balances. Requires Bearer API key.",
        responses: {
          "200": {
            description: "Vault balances",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    vaultAddress: { type: "string" },
                    weth: { type: "string" },
                    usdc: { type: "string" },
                  },
                },
              },
            },
          },
          "401": { description: "Missing or invalid API key" },
        },
      },
    },
    "/api/rwa/portfolio": {
      get: {
        operationId: "getRwaPortfolio",
        summary: "Get gitStock positions and live P&L for the authenticated user",
        description: "Returns all Ondo tokenized stock holdings with current USD value and P&L. Requires Bearer API key.",
        responses: {
          "200": {
            description: "Portfolio with positions and total USD value",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    positions: { type: "array", items: { type: "object" } },
                    totalUsd: { type: "number" },
                  },
                },
              },
            },
          },
          "401": { description: "Missing or invalid API key" },
        },
      },
    },
    "/api/auth/api-key": {
      post: {
        operationId: "generateApiKey",
        summary: "Generate (or rotate) a GitBranch API key",
        description: "Creates a new API key for the authenticated user. The key is shown only once — save it immediately. Requires session auth (use this from the gitbranch.org dashboard).",
        security: [{ sessionAuth: [] }],
        responses: {
          "200": {
            description: "New API key — shown only once",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    apiKey: { type: "string", example: "gb_abc123..." },
                    message: { type: "string" },
                  },
                },
              },
            },
          },
          "401": { description: "Not authenticated" },
        },
      },
    },
  },
};

router.get("/openapi-gpt.json", (_req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.json(GPT_SPEC);
});

export default router;
