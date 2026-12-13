import { and, asc, eq, inArray, lte } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
import { inTx, isUniqueViolation } from "@/lib/db/tx";
import { followThrough, looksUnused, type PlanStatus } from "./cancel";

const DAY = 86_400_000;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const OPEN: PlanStatus[] = ["planned", "not_yet"];

/** At most one open plan per subscription. If old data has more, the earliest-due one is the plan. Expects rows sorted by dueBy, id. */
const openPlanOf = <P extends { status: PlanStatus }>(rows: P[]) => rows.find((p) => OPEN.includes(p.status)) ?? null;

export async function getReview(db: Db, userId: string, now = new Date()) {
  const subsRows = await db.select().from(s.subscriptions)
    .where(and(eq(s.subscriptions.userId, userId), eq(s.subscriptions.status, "active"))).orderBy(asc(s.subscriptions.name));
  const plans = subsRows.length ? await db.select().from(s.cancelPlans)
    .where(inArray(s.cancelPlans.subscriptionId, subsRows.map((x) => x.id))).orderBy(asc(s.cancelPlans.dueBy), asc(s.cancelPlans.id)) : [];
  const items = subsRows.map((x) => {
    const mine = plans.filter((p) => p.subscriptionId === x.id);
    const plan = openPlanOf(mine); // the same pick getDuePlans makes, so the list and the card agree
    const kept = mine.some((p) => p.status === "dropped");
    return {
      id: x.id, name: x.name, monthlyCents: x.monthlyCents, lastUsedAt: x.lastUsedAt,
      maybeUnused: looksUnused(x.lastUsedAt, now),
      plan: plan ? { id: plan.id, dueBy: plan.dueBy, status: plan.status } : null,
      kept, canPlan: !plan && !kept,
    };
  });
  return { items, monthlyTotalCents: items.reduce((a, b) => a + b.monthlyCents, 0) };
}

export type PlanResult = { ok: true; id: number } | { ok: false; reason: "not_found" | "already_planned" | "kept" | "bad_due" };

export async function createCancelPlan(db: Db, userId: string, subscriptionId: number, dueInDays: number, now = new Date()): Promise<PlanResult> {
  if (!Number.isInteger(dueInDays) || dueInDays < 1 || dueInDays > 30) return { ok: false, reason: "bad_due" };
  const [sub] = await db.select().from(s.subscriptions)
    .where(and(eq(s.subscriptions.id, subscriptionId), eq(s.subscriptions.userId, userId), eq(s.subscriptions.status, "active")));
  if (!sub) return { ok: false, reason: "not_found" };
  const prior = await db.select({ status: s.cancelPlans.status }).from(s.cancelPlans).where(eq(s.cancelPlans.subscriptionId, subscriptionId));
  if (prior.some((p) => OPEN.includes(p.status))) return { ok: false, reason: "already_planned" };
  // "I'm keeping it" is a decision: don't offer or ask again.
  if (prior.some((p) => p.status === "dropped")) return { ok: false, reason: "kept" };
  try {
    const id = await inTx(db, async (tx) => {
      const [row] = await tx.insert(s.cancelPlans).values({
        userId, subscriptionId, dueBy: isoDate(new Date(now.getTime() + dueInDays * DAY)), status: "planned", createdAt: now,
      }).returning({ id: s.cancelPlans.id });
      await logEvent(tx, { userId, name: "cancel_plan_created", props: { planId: row.id, dueInDays, monthlyCents: sub.monthlyCents }, at: now });
      return row.id;
    });
    return { ok: true, id };
  } catch (e) {
    // Lost a race to another request: the database's one-open-plan index said no.
    if (isUniqueViolation(e)) return { ok: false, reason: "already_planned" };
    throw e;
  }
}

/** Plans whose date has arrived and that haven't been answered: what the ritual asks "Did it happen?" about. */
export async function getDuePlans(db: Db, userId: string, now = new Date()) {
  const rows = await db.select({ id: s.cancelPlans.id, dueBy: s.cancelPlans.dueBy, status: s.cancelPlans.status, subscriptionId: s.cancelPlans.subscriptionId, subscriptionName: s.subscriptions.name, monthlyCents: s.subscriptions.monthlyCents })
    .from(s.cancelPlans).innerJoin(s.subscriptions, eq(s.subscriptions.id, s.cancelPlans.subscriptionId))
    .where(and(eq(s.cancelPlans.userId, userId), inArray(s.cancelPlans.status, OPEN), eq(s.subscriptions.status, "active")))
    .orderBy(asc(s.cancelPlans.dueBy), asc(s.cancelPlans.id));
  // One per subscription (the same pick getReview makes), then only those whose date has arrived.
  const seen = new Set<number>();
  return rows.filter((r) => !seen.has(r.subscriptionId) && seen.add(r.subscriptionId)).filter((r) => r.dueBy <= isoDate(now));
}

export type CheckAnswer = "done" | "not_yet" | "dropped";

export async function checkPlan(db: Db, userId: string, planId: number, answer: CheckAnswer, now = new Date()) {
  if (!["done", "not_yet", "dropped"].includes(answer)) throw new Error("Unknown answer");
  const [plan] = await db.select().from(s.cancelPlans).where(and(eq(s.cancelPlans.id, planId), eq(s.cancelPlans.userId, userId)));
  if (!plan) throw new Error("Plan not found");
  if (!OPEN.includes(plan.status)) throw new Error("Plan already answered");
  const patch: Partial<typeof s.cancelPlans.$inferInsert> = { status: answer, checkedAt: now };
  if (answer === "not_yet") patch.dueBy = isoDate(new Date(now.getTime() + 7 * DAY));
  await inTx(db, async (tx) => {
    await tx.update(s.cancelPlans).set(patch).where(eq(s.cancelPlans.id, planId));
    if (answer === "done") await tx.update(s.subscriptions).set({ status: "cancelled" }).where(eq(s.subscriptions.id, plan.subscriptionId));
    await logEvent(tx, { userId, name: "cancel_plan_checked", props: { planId, status: answer }, at: now });
  });
  return { dueBy: patch.dueBy ?? plan.dueBy };
}

/**
 * One status per subscription, so duplicate rows never inflate "Plans made".
 * "done" counts only when the subscription really is cancelled; precedence: done > open > dropped.
 */
export async function getFollowThrough(db: Db, userId: string) {
  const rows = await db.select({ sid: s.cancelPlans.subscriptionId, status: s.cancelPlans.status, subStatus: s.subscriptions.status })
    .from(s.cancelPlans).innerJoin(s.subscriptions, eq(s.subscriptions.id, s.cancelPlans.subscriptionId))
    .where(eq(s.cancelPlans.userId, userId)).orderBy(asc(s.cancelPlans.dueBy), asc(s.cancelPlans.id));
  const rank: Record<PlanStatus, number> = { done: 3, planned: 2, not_yet: 2, dropped: 1 };
  const per = new Map<number, PlanStatus>();
  for (const r of rows) {
    const st: PlanStatus | null = r.status === "done" ? (r.subStatus === "cancelled" ? "done" : null) : r.status;
    if (!st) continue;
    const cur = per.get(r.sid);
    if (!cur || rank[st] > rank[cur]) per.set(r.sid, st);
  }
  return followThrough([...per.values()]);
}
