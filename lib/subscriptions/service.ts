import { and, asc, eq, inArray, lte } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
import { followThrough, looksUnused, type PlanStatus } from "./cancel";

const DAY = 86_400_000;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const OPEN: PlanStatus[] = ["planned", "not_yet"];

export async function getReview(db: Db, userId: string, now = new Date()) {
  const subsRows = await db.select().from(s.subscriptions)
    .where(and(eq(s.subscriptions.userId, userId), eq(s.subscriptions.status, "active"))).orderBy(asc(s.subscriptions.name));
  const plans = subsRows.length ? await db.select().from(s.cancelPlans)
    .where(and(inArray(s.cancelPlans.subscriptionId, subsRows.map((x) => x.id)), inArray(s.cancelPlans.status, OPEN))) : [];
  const items = subsRows.map((x) => {
    const plan = plans.find((p) => p.subscriptionId === x.id);
    return {
      id: x.id, name: x.name, monthlyCents: x.monthlyCents, lastUsedAt: x.lastUsedAt,
      maybeUnused: looksUnused(x.lastUsedAt, now),
      plan: plan ? { id: plan.id, dueBy: plan.dueBy, status: plan.status } : null,
    };
  });
  return { items, monthlyTotalCents: items.reduce((a, b) => a + b.monthlyCents, 0) };
}

export type PlanResult = { ok: true; id: number } | { ok: false; reason: "not_found" | "already_planned" | "bad_due" };

export async function createCancelPlan(db: Db, userId: string, subscriptionId: number, dueInDays: number, now = new Date()): Promise<PlanResult> {
  if (!Number.isInteger(dueInDays) || dueInDays < 1 || dueInDays > 30) return { ok: false, reason: "bad_due" };
  const [sub] = await db.select().from(s.subscriptions)
    .where(and(eq(s.subscriptions.id, subscriptionId), eq(s.subscriptions.userId, userId), eq(s.subscriptions.status, "active")));
  if (!sub) return { ok: false, reason: "not_found" };
  const [open] = await db.select().from(s.cancelPlans).where(and(eq(s.cancelPlans.subscriptionId, subscriptionId), inArray(s.cancelPlans.status, OPEN)));
  if (open) return { ok: false, reason: "already_planned" };
  const [row] = await db.insert(s.cancelPlans).values({
    userId, subscriptionId, dueBy: isoDate(new Date(now.getTime() + dueInDays * DAY)), status: "planned", createdAt: now,
  }).returning({ id: s.cancelPlans.id });
  await logEvent(db, { userId, name: "cancel_plan_created", props: { planId: row.id, dueInDays, monthlyCents: sub.monthlyCents }, at: now });
  return { ok: true, id: row.id };
}

/** Plans whose date has arrived and that haven't been answered: what the ritual asks "Did it happen?" about. */
export async function getDuePlans(db: Db, userId: string, now = new Date()) {
  return db.select({ id: s.cancelPlans.id, dueBy: s.cancelPlans.dueBy, status: s.cancelPlans.status, subscriptionName: s.subscriptions.name, monthlyCents: s.subscriptions.monthlyCents })
    .from(s.cancelPlans).innerJoin(s.subscriptions, eq(s.subscriptions.id, s.cancelPlans.subscriptionId))
    .where(and(eq(s.cancelPlans.userId, userId), inArray(s.cancelPlans.status, OPEN), lte(s.cancelPlans.dueBy, isoDate(now))))
    .orderBy(asc(s.cancelPlans.dueBy));
}

export type CheckAnswer = "done" | "not_yet" | "dropped";

export async function checkPlan(db: Db, userId: string, planId: number, answer: CheckAnswer, now = new Date()) {
  if (!["done", "not_yet", "dropped"].includes(answer)) throw new Error("Unknown answer");
  const [plan] = await db.select().from(s.cancelPlans).where(and(eq(s.cancelPlans.id, planId), eq(s.cancelPlans.userId, userId)));
  if (!plan) throw new Error("Plan not found");
  const patch: Partial<typeof s.cancelPlans.$inferInsert> = { status: answer, checkedAt: now };
  if (answer === "not_yet") patch.dueBy = isoDate(new Date(now.getTime() + 7 * DAY));
  await db.update(s.cancelPlans).set(patch).where(eq(s.cancelPlans.id, planId));
  if (answer === "done") await db.update(s.subscriptions).set({ status: "cancelled" }).where(eq(s.subscriptions.id, plan.subscriptionId));
  await logEvent(db, { userId, name: "cancel_plan_checked", props: { planId, status: answer }, at: now });
}

export async function getFollowThrough(db: Db, userId: string) {
  const rows = await db.select({ status: s.cancelPlans.status }).from(s.cancelPlans).where(eq(s.cancelPlans.userId, userId));
  return followThrough(rows.map((r) => r.status));
}
