import { and, eq, gte, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { events } from "@/lib/db/schema";

export const ASK_COOKIE = "ask_client";
export const ASK_DAILY_LIMIT = Number(process.env.ASK_DAILY_LIMIT ?? 20);
export const ASK_LIMIT_TEXT = "That's all the questions for today in this demo. Every lesson is still open to explore, and you can ask again tomorrow.";

/** Per-browser daily cap (UTC day). Refused asks (outcome "limited") don't count against it. */
export async function checkAskQuota(db: Db, client: string, opts: { limit?: number; now?: Date } = {}) {
  const limit = opts.limit ?? ASK_DAILY_LIMIT;
  const now = opts.now ?? new Date();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(events).where(and(
    eq(events.name, "question_asked"),
    gte(events.at, dayStart),
    sql`${events.at} <= ${now.toISOString()}`,
    sql`${events.props}->>'client' = ${client}`,
    sql`coalesce(${events.props}->>'outcome', '') <> 'limited'`,
  ));
  const used = Number(n);
  return { allowed: used < limit, used, remaining: Math.max(0, limit - used) };
}
