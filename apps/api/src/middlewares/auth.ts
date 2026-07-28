import type { Request, Response, NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function tryApiKeyAuth(req: Request): Promise<boolean> {
  const authHeader = req.headers["authorization"];
  if (!authHeader?.startsWith("Bearer ")) return false;
  const key = authHeader.slice(7).trim();
  if (!key) return false;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.apiKey, key)).limit(1);
  if (!user) return false;
  req.session.githubId = user.githubId;
  req.session.githubLogin = user.githubLogin;
  return true;
}

// Accepts either a session cookie (web) or `Authorization: Bearer <api_key>` (mobile).
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.session?.githubId) {
    next();
    return;
  }
  if (await tryApiKeyAuth(req)) {
    next();
    return;
  }
  res.status(401).json({ error: "Not authenticated. Use session cookie or Authorization: Bearer <api_key>." });
}

// Kept as an alias for call sites that want to be explicit about accepting an API key.
export const requireAuthOrApiKey = requireAuth;
