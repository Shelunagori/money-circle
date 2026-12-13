import { describe, it, expect, beforeEach, vi } from "vitest";
import { eq } from "drizzle-orm";

// Make logEvent fail on demand, to prove the writes before it roll back.
const fail = vi.hoisted(() => ({ on: false }));
vi.mock("@/lib/events", async (orig) => {
  const real = await orig<typeof import("@/lib/events")>();
  return { ...real, logEvent: async (...a: Parameters<typeof real.logEvent>) => { if (fail.on) throw new Error("event store down"); return real.logEvent(...a); } };
});

import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as goals from "@/lib/goals/service";
import * as subs from "@/lib/subscriptions/service";
import * as circle from "@/lib/circle/service";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
const t0 = new Date("2026-11-01T00:00:00Z");
let db: Db, goalId: number, subId: number, planId: number;

beforeEach(async () => {
  fail.on = false;
  db = await createTestDb();
  await db.insert(s.users).values(["maya", "jo"].map((id) => ({ id, name: id, avatarColor: "#fff", cohort: "circle" as const, isDemo: true, joinedAt: t0 })));
  const [c] = await db.insert(s.circles).values({ name: "Ours", createdAt: t0 }).returning();
  await db.insert(s.circleMembers).values(["maya", "jo"].map((userId) => ({ circleId: c.id, userId, joinedAt: t0 })));
  [{ id: goalId }] = await db.insert(s.goals).values({ userId: "maya", name: "Pot", targetCents: 100000, balanceCents: 50000 }).returning();
  [{ id: subId }] = await db.insert(s.subscriptions).values({ userId: "maya", name: "FitDaily", monthlyCents: 2499, lastUsedAt: now }).returning();
  [{ id: planId }] = await db.insert(s.cancelPlans).values({ userId: "maya", subscriptionId: subId, dueBy: "2026-12-10", status: "planned", createdAt: t0 }).returning();
});

describe("multi-write actions are all-or-nothing", () => {
  it("withdrawal: if the event can't be written, no attempt, no transaction, balance unchanged", async () => {
    fail.on = true;
    await expect(goals.completeWithdrawal(db, "maya", goalId, 10000, 10000, now)).rejects.toThrow();
    const [g] = await db.select().from(s.goals).where(eq(s.goals.id, goalId));
    expect(g.balanceCents).toBe(50000);
    expect(await db.select().from(s.withdrawalAttempts)).toHaveLength(0);
    expect(await db.select().from(s.transactions)).toHaveLength(0);
  });
  it("cancel answer 'done': plan stays open and the subscription stays active", async () => {
    fail.on = true;
    await expect(subs.checkPlan(db, "maya", planId, "done", now)).rejects.toThrow();
    const [p] = await db.select().from(s.cancelPlans).where(eq(s.cancelPlans.id, planId));
    const [sub] = await db.select().from(s.subscriptions).where(eq(s.subscriptions.id, subId));
    expect(p.status).toBe("planned");
    expect(sub.status).toBe("active");
  });
  it("post: no post without its event", async () => {
    fail.on = true;
    await expect(circle.createPost(db, { userId: "maya", kind: "win", body: "Lunch from home", now })).rejects.toThrow();
    expect(await db.select().from(s.circlePosts)).toHaveLength(0);
  });
});
