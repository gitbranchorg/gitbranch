import { Router } from "express";
import { db } from "@workspace/db";
import { rwaPositions, gitStockContracts, corporateActions } from "@workspace/db/schema";
import { requireAuthOrApiKey } from "../middlewares/auth";
import { eq, desc } from "drizzle-orm";
import { listTickers, isValidTicker, getAsset, hasPriceFeed, getLivePrice, getAllPrices, PriceUnavailableError } from "@workspace/rwa";

const router = Router();

// GET /api/rwa/stocks — list all available Robinhood Chain tickers
router.get("/rwa/stocks", async (req, res) => {
  const tickers = listTickers();

  const deployed = await db
    .select()
    .from(gitStockContracts)
    .then((rows) => Object.fromEntries(rows.map((r) => [r.ticker, r.contractAddress])));

  const stocks = tickers.map((ticker) => {
    const asset = getAsset(ticker);
    return {
      ticker,
      name: asset.name,
      rhTokenAddress: asset.address,          // canonical RH chain token
      gitStockContract: deployed[ticker] ?? null,
    };
  });

  res.json(stocks);
});

// GET /api/rwa/price/:ticker — live price from Pyth
router.get("/rwa/price/:ticker", async (req, res) => {
  const { ticker } = req.params;
  if (!ticker || !isValidTicker(ticker)) {
    res.status(400).json({ error: `Unknown ticker: ${ticker}` });
    return;
  }

  const upper = ticker.toUpperCase();
  if (!hasPriceFeed(upper)) {
    res.status(400).json({ error: `No Pyth price feed available for ${upper}. Try a different ticker.` });
    return;
  }

  try {
    const priceUsd = await getLivePrice(upper);
    res.json({ ticker: upper, priceUsd, updatedAt: new Date().toISOString() });
  } catch (err) {
    req.log.error({ err }, "Pyth price fetch failed");
    if (err instanceof PriceUnavailableError) {
      res.status(503).json({ error: err.message });
    } else {
      res.status(502).json({ error: "Price feed unavailable" });
    }
  }
});

// GET /api/rwa/portfolio — all gitStock positions for current user
router.get("/rwa/portfolio", requireAuthOrApiKey, async (req, res) => {
  const githubId = String(req.session.githubId!);

  const positions = await db
    .select()
    .from(rwaPositions)
    .where(eq(rwaPositions.githubId, githubId));

  if (positions.length === 0) {
    res.json({ positions: [], totalUsd: 0 });
    return;
  }

  const tickers = positions.map((p) => p.ticker);
  let prices: Record<string, number> = {};
  try {
    prices = await getAllPrices(tickers);
  } catch {
    // return without live prices — display cost basis only
  }

  const enriched = positions.map((p) => {
    const asset = isValidTicker(p.ticker) ? getAsset(p.ticker) : null;
    const amount = Number(BigInt(p.amount)) / 1e18;
    const price  = prices[p.ticker] ?? 0;
    const valueUsd = amount * price;
    const costBasisUsdg = Number(BigInt(p.costBasisUsdg)) / 1e18;

    return {
      ticker:           p.ticker,
      name:             asset?.name ?? p.ticker,
      rhTokenAddress:   p.rhTokenAddress,
      gitStockContract: p.gitStockContract,
      vaultAddress:     p.vaultAddress,
      amount:           p.amount,
      amountHuman:      amount,
      priceUsd:         price,
      valueUsd,
      costBasisUsdg,
      pnlUsdg:          p.pnlUsdg ?? 0,
      updatedAt:        p.updatedAt,
    };
  });

  const totalUsd = enriched.reduce((s, p) => s + p.valueUsd, 0);
  res.json({ positions: enriched, totalUsd });
});

// GET /api/rwa/corporate-actions — recent corporate actions (splits, dividends)
router.get("/rwa/corporate-actions", async (req, res) => {
  const actions = await db
    .select()
    .from(corporateActions)
    .orderBy(desc(corporateActions.effectiveDate))
    .limit(50);
  res.json(actions);
});

export default router;
