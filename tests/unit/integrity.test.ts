import { describe, it, expect, beforeEach } from "vitest";
import { eq, sql } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as subs from "@/lib/subscriptions/service";
import * as circle from "@/lib/circle/service";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
const t0 = new Date("2026-11-01T00:00:00Z");
let db: Db, circleId: number, subId: number, goalId: number, postId: number;

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values(["maya", "jo"].map((id) => ({ id, name: id, avatarColor: "#fff", cohort: "circle" as const, isDemo: true, joinedAt: t0 })));
  [{ id: circleId }] = await db.insert(s.circles).values({ name: "Ours", createdAt: t0 }).returning();
  await db.insert(s.circleMembers).values(["maya", "jo"].map((userId) => ({ circleId, userId, joinedAt: t0 })));
  [{ id: subId }] = await db.insert(s.subscriptions).values({ userId: "maya", name: "FitDaily", monthlyCents: 2499, lastUsedAt: now }).returning();
  [{ id: goalId }] = await db.insert(s.goals).values({ userId: "maya", name: "Pot", targetCents: 100000, balanceCents: 50000 }).returning();
  [{ id: postId }] = await db.insert(s.circlePosts).values({ circleId, userId: "jo", kind: "win", body: "hi", at: t0 }).returning();
});

const rejects = (p: Promise<unknown>) => expect(p).rejects.toThrow();

describe("database constraints (not just code)", () => {
  it("at most one open cancel plan per subscription; closed ones don't count", async () => {
    const plan = (status: "planned" | "not_yet" | "done" | "dropped") => db.insert(s.cancelPlans).values({ userId: "maya", subscriptionId: subId, dueBy: "2026-12-20", status, createdAt: now });
    await plan("dropped");
    await plan("planned");
    await rejects(plan("not_yet"));
    await rejects(plan("planned"));
  });
  it("one membership per person per circle", async () => {
    await rejects(db.insert(s.circleMembers).values({ circleId, userId: "maya", joinedAt: now }));
  });
  it("one ritual per person per week", async () => {
    await db.insert(s.rituals).values({ userId: "maya", week: "2026-12-14", startedAt: now });
    await rejects(db.insert(s.rituals).values({ userId: "maya", week: "2026-12-14", startedAt: now }));
  });
  it("one nudge per sender → recipient per week, one report per person per post, one auto-transfer per goal", async () => {
    const n = () => db.insert(s.nudges).values({ circleId, fromUserId: "maya", toUserId: "jo", week: "2026-12-14", at: now });
    await n(); await rejects(n());
    const r = () => db.insert(s.reports).values({ reporterId: "maya", postId, reason: "x", at: now });
    await r(); await rejects(r());
    const a = () => db.insert(s.autoTransfers).values({ userId: "maya", goalId, amountCents: 2500, cadence: "weekly" });
    await a(); await rejects(a());
  });
  it("checks: positive amounts, final ≤ requested, steps 0–5, no negative balances or targets", async () => {
    await rejects(db.insert(s.transactions).values({ userId: "maya", goalId, type: "deposit", amountCents: 0, at: now }));
    await rejects(db.insert(s.withdrawalAttempts).values({ userId: "maya", goalId, requestedCents: 100, finalCents: 200, outcome: "withdrew_full", at: now }));
    await rejects(db.insert(s.rituals).values({ userId: "jo", week: "2026-12-14", startedAt: now, stepsDone: 6 }));
    await rejects(db.update(s.goals).set({ balanceCents: -1 }).where(eq(s.goals.id, goalId)));
    await rejects(db.insert(s.subscriptions).values({ userId: "maya", name: "X", monthlyCents: -5, lastUsedAt: now }));
  });
  it("deleting a post takes its reactions and reports with it; deleting a goal its transfers and history", async () => {
    await db.insert(s.reactions).values({ postId, userId: "maya", emoji: "👏" });
    await db.insert(s.reports).values({ reporterId: "maya", postId, reason: "x", at: now });
    await db.delete(s.circlePosts).where(eq(s.circlePosts.id, postId));
    expect(await db.select().from(s.reactions)).toHaveLength(0);
    expect(await db.select().from(s.reports)).toHaveLength(0);
    await db.insert(s.autoTransfers).values({ userId: "maya", goalId, amountCents: 2500, cadence: "weekly" });
    await db.insert(s.transactions).values({ userId: "maya", goalId, type: "deposit", amountCents: 2500, at: now });
    await db.delete(s.goals).where(eq(s.goals.id, goalId));
    expect(await db.select().from(s.autoTransfers)).toHaveLength(0);
    expect(await db.select().from(s.transactions)).toHaveLength(0);
  });
  it("users can't be deleted out from under their data (restrict)", async () => {
    await rejects(db.delete(s.users).where(eq(s.users.id, "jo")));
  });
});

describe("races end in one row, reported as the normal result", () => {
  it("two cancel plans at once: exactly one is made, the other is 'already_planned'", async () => {
    const rs = await Promise.all([subs.createCancelPlan(db, "maya", subId, 7, now), subs.createCancelPlan(db, "maya", subId, 3, now)]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(rs.find((r) => !r.ok)).toEqual({ ok: false, reason: "already_planned" });
    expect(await db.select().from(s.cancelPlans)).toHaveLength(1);
  });
  it("two reports at once: one report row", async () => {
    await Promise.all([circle.reportPost(db, "maya", postId, "a"), circle.reportPost(db, "maya", postId, "b")]);
    const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(s.reports);
    expect(Number(n)).toBe(1);
  });
});
