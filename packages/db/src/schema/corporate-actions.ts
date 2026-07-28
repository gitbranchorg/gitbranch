import { pgTable, serial, text, integer, timestamp, doublePrecision } from "drizzle-orm/pg-core";

/**
 * Records stock split / reverse-split / dividend reinvestment events applied to rwa_positions.
 *
 * When a split is applied:
 *   - rwa_positions.amount *= numerator / denominator
 *   - rwa_positions.cost_basis_usdc stays the same (total investment unchanged)
 *   - P&L is unaffected because price adjusts inversely with the split ratio
 *
 * Example: NVDA 10:1 forward split -> numerator=10, denominator=1
 *   amount x10, price /10, cost_basis unchanged, P&L unchanged.
 */
export const corporateActions = pgTable("corporate_actions", {
  id:                 serial("id").primaryKey(),
  ticker:             text("ticker").notNull(),
  actionType:         text("action_type").notNull(),      // "split" | "reverse_split" | "dividend_reinvest"
  numerator:          integer("numerator").notNull(),      // new shares per old share
  denominator:        integer("denominator").notNull(),    // always 1 for forward splits
  ratioLabel:         text("ratio_label").notNull(),       // e.g. "10:1"
  effectiveDate:      text("effective_date").notNull(),    // ISO date string "2024-06-10"
  positionsAffected:  integer("positions_affected").default(0),
  totalAmountAdjusted: text("total_amount_adjusted").default("0"),
  notes:              text("notes"),
  appliedAt:          timestamp("applied_at", { withTimezone: true }).defaultNow(),
  appliedBy:          text("applied_by").default("relayer"),
});

export type CorporateAction = typeof corporateActions.$inferSelect;
export type InsertCorporateAction = typeof corporateActions.$inferInsert;
