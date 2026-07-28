import { pgTable, serial, text, timestamp, uniqueIndex, doublePrecision } from "drizzle-orm/pg-core";

export const rwaPositions = pgTable("rwa_positions", {
  id:               serial("id").primaryKey(),
  githubId:         text("github_id").notNull(),
  ticker:           text("ticker").notNull(),
  rhTokenAddress:   text("rh_token_address").notNull(),   // canonical RH chain ERC-20 address
  gitStockContract: text("git_stock_contract").notNull(), // GitBranchStockToken address
  vaultAddress:     text("vault_address").notNull(),      // GitBranchVault address
  amount:           text("amount").notNull().default("0"),
  costBasisUsdg:    text("cost_basis_usdg").notNull().default("0"), // cost in USDG (18 dec)
  preferredReturn:  text("preferred_return").default("usdg"),       // "usdg" | "eth"
  buyTxRh:          text("buy_tx_rh"),                    // tx hash on Robinhood Chain
  pnlUsdg:          doublePrecision("pnl_usdg").default(0),
  createdAt:        timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt:        timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  uniqueIndex("rwa_positions_github_ticker_idx").on(t.githubId, t.ticker),
]);

export type RwaPosition = typeof rwaPositions.$inferSelect;
export type InsertRwaPosition = typeof rwaPositions.$inferInsert;
