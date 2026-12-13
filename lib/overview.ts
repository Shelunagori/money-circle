import { and, eq, gte, inArray, isNotNull } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { looksUnused } from "@/lib/subscriptions/cancel";
import { isoWeek } from "@/lib/circle/streak";
import { computeScore } from "@/lib/score";
import { deriveJourney } from "@/lib/journey";

/** Reads the synthetic data behind the score and journey. The cushion is the auto-pot goal. */
export async function getOverview(db: Db, userId: string, now = new Date()) {
  const goals = await db.select().from(s.goals).where(eq(s.goals.userId, userId));
  const emergencyCents = goals.find((g) => g.isAutoPot)?.balanceCents ?? 0;
  const autos = await db.select().from(s.autoTransfers).where(and(eq(s.autoTransfers.userId, userId), eq(s.autoTransfers.active, true)));
  const subs = await db.select().from(s.subscriptions).where(and(eq(s.subscriptions.userId, userId), eq(s.subscriptions.status, "active")));
  const unused = subs.filter((x) => looksUnused(x.lastUsedAt, now));
  const plans = unused.length ? await db.select().from(s.cancelPlans)
    .where(and(inArray(s.cancelPlans.subscriptionId, unused.map((x) => x.id)), inArray(s.cancelPlans.status, ["planned", "not_yet"]))) : [];
  const fourWeeksAgo = isoWeek(new Date(now.getTime() - 21 * 86_400_000));
  const recent = await db.select({ id: s.rituals.id }).from(s.rituals)
    .where(and(eq(s.rituals.userId, userId), isNotNull(s.rituals.completedAt), gte(s.rituals.week, fourWeeksAgo)));
  const allDone = await db.select({ id: s.rituals.id }).from(s.rituals).where(and(eq(s.rituals.userId, userId), isNotNull(s.rituals.completedAt)));
  const score = computeScore({
    emergencyCents, autoSaving: autos.length > 0, unusedActiveSubs: unused.length,
    openCancelPlans: new Set(plans.map((p) => p.subscriptionId)).size, ritualsLast4Weeks: Math.min(4, recent.length),
  });
  const journey = deriveJourney({ accountsConnected: true, emergencyCents, autoSaving: autos.length > 0, ritualsCompleted: allDone.length });
  return { score, journey };
}
