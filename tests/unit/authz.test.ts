import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as circle from "@/lib/circle/service";
import * as goals from "@/lib/goals/service";
import * as ritual from "@/lib/ritual/service";
import * as subs from "@/lib/subscriptions/service";
import { resolveDemoUser } from "@/lib/demo-user";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
const t0 = new Date("2026-11-01T00:00:00Z");
let db: Db;
let zedPost: number, joGoal: number, joRitual: number, joSub: number, joPlan: number;

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values([
    ...["maya", "jo", "zed"].map((id) => ({ id, name: id, avatarColor: "#fff", cohort: "circle" as const, isDemo: true, joinedAt: t0 })),
    { id: "sim1", name: "Sim", avatarColor: "#fff", cohort: "circle" as const, isDemo: false, joinedAt: t0 },
  ]);
  const [c1, c2] = await db.insert(s.circles).values([{ name: "Ours", createdAt: t0 }, { name: "Theirs", createdAt: t0 }]).returning();
  await db.insert(s.circleMembers).values([
    { circleId: c1.id, userId: "maya", joinedAt: t0 }, { circleId: c1.id, userId: "jo", joinedAt: t0 },
    { circleId: c2.id, userId: "zed", joinedAt: t0 },
  ]);
  [{ id: zedPost }] = await db.insert(s.circlePosts).values({ circleId: c2.id, userId: "zed", kind: "win", body: "hi", at: t0 }).returning();
  [{ id: joGoal }] = await db.insert(s.goals).values({ userId: "jo", name: "Jo's pot", targetCents: 100000, balanceCents: 50000 }).returning();
  [{ id: joRitual }] = await db.insert(s.rituals).values({ userId: "jo", week: "2026-12-14", startedAt: now, stepsDone: 0 }).returning();
  [{ id: joSub }] = await db.insert(s.subscriptions).values({ userId: "jo", name: "GameHub", monthlyCents: 999, lastUsedAt: now }).returning();
  [{ id: joPlan }] = await db.insert(s.cancelPlans).values({ userId: "jo", subscriptionId: joSub, dueBy: "2026-12-10", status: "planned", createdAt: t0 }).returning();
});

describe("demo user", () => {
  it("only real demo users act; unknown or simulated ids are refused (no silent fallback)", async () => {
    expect((await resolveDemoUser(db, "maya"))?.id).toBe("maya");
    expect(await resolveDemoUser(db, "nobody")).toBeNull();
    expect(await resolveDemoUser(db, "sim1")).toBeNull();
    expect(await resolveDemoUser(db, undefined)).toBeNull();
  });
});

describe("circle: refused outside your own circle", () => {
  it("can't react to or report a post in another circle", async () => {
    await expect(circle.toggleReaction(db, "maya", zedPost, "👏")).rejects.toThrow();
    await expect(circle.reportPost(db, "maya", zedPost, "x")).rejects.toThrow();
    expect(await db.select().from(s.reactions)).toHaveLength(0);
    expect(await db.select().from(s.reports)).toHaveLength(0);
  });
  it("can't nudge someone in another circle", async () => {
    expect(await circle.sendNudge(db, "maya", "zed", now)).toEqual({ ok: false, reason: "not_in_circle" });
  });
  it("can't mute someone who isn't in your circle", async () => {
    await expect(circle.muteUser(db, "maya", "zed")).rejects.toThrow();
    expect(await db.select().from(s.mutes)).toHaveLength(0);
  });
  it("after leaving: can't post, react, nudge, mute or leave again", async () => {
    const [{ id: joPost }] = await db.insert(s.circlePosts).values({ circleId: (await circle.getMembership(db, "jo"))!.circleId, userId: "jo", kind: "win", body: "yo", at: t0 }).returning();
    await circle.leaveCircle(db, "maya", now);
    expect((await circle.createPost(db, { userId: "maya", kind: "win", body: "still here?", now })).status).toBe("invalid");
    await expect(circle.toggleReaction(db, "maya", joPost, "👏")).rejects.toThrow();
    expect((await circle.sendNudge(db, "maya", "jo", now)).ok).toBe(false);
    await expect(circle.muteUser(db, "maya", "jo")).rejects.toThrow();
    await expect(circle.leaveCircle(db, "maya", now)).rejects.toThrow();
  });
});

describe("ownership: refused on someone else's data", () => {
  it("withdrawals and auto-transfer on Jo's goal", async () => {
    expect(await goals.startWithdrawal(db, "maya", joGoal, 1000, now)).toMatchObject({ ok: false, reason: "not_found" });
    expect(await goals.completeWithdrawal(db, "maya", joGoal, 1000, 1000, now)).toMatchObject({ ok: false, reason: "not_found" });
    await expect(goals.setAutoTransfer(db, "maya", joGoal, { amountCents: 2500, cadence: "weekly" })).rejects.toThrow();
    const [g] = await db.select().from(s.goals).where(eq(s.goals.id, joGoal));
    expect(g.balanceCents).toBe(50000);
  });
  it("Jo's ritual", async () => {
    await expect(ritual.completeStep(db, "maya", joRitual, 1, now)).rejects.toThrow();
    await expect(ritual.answerPulse(db, "maya", joRitual, 3, now)).rejects.toThrow();
    await expect(ritual.finishRitual(db, "maya", joRitual, "thanks", now)).rejects.toThrow();
  });
  it("Jo's subscription and cancel plan", async () => {
    expect(await subs.createCancelPlan(db, "maya", joSub, 7, now)).toEqual({ ok: false, reason: "not_found" });
    await expect(subs.checkPlan(db, "maya", joPlan, "done", now)).rejects.toThrow();
    const [sub] = await db.select().from(s.subscriptions).where(eq(s.subscriptions.id, joSub));
    expect(sub.status).toBe("active");
  });
});
