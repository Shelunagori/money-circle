import { and, eq, gte, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { events } from "@/lib/db/schema";

/** Per-user daily caps (UTC day), counted from the event log like Ask's. Refused attempts log a different event, so they don't count. */
export const POST_DAILY_LIMIT = Number(process.env.POST_DAILY_LIMIT ?? 10);
export const NUDGE_DAILY_LIMIT = Number(process.env.NUDGE_DAILY_LIMIT ?? 5);
export const POST_LIMIT_TEXT = "That's plenty of sharing for one day. Your circle will love hearing more tomorrow.";
export const NUDGE_LIMIT_TEXT = "You've sent your nudges for today. Kind of you to look out for everyone.";

export async function usedToday(db: Db, userId: string, eventName: string, now: Date) {
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(events).where(and(
    eq(events.userId, userId), eq(events.name, eventName), gte(events.at, dayStart), sql`${events.at} <= ${now.toISOString()}`,
  ));
  return Number(n);
}
