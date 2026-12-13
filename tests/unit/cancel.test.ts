import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as subs from "@/lib/subscriptions/service";
import { followThrough, looksUnused } from "@/lib/subscriptions/cancel";
import type { Db } from "@/lib/db/client";

const DAY = 86_400_000;
const now = new Date("2026-12-16T12:00:00Z");
let db: Db;
let subIds: number[];
const ev = async (name: string) => db.select().from(s.events).where(eq(s.events.name, name));

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values([
    { id: "maya", name: "Maya", avatarColor: "#fff", cohort: "circle", isDemo: true, joinedAt: now },
    { id: "jo", name: "Jo", avatarColor: "#fff", cohort: "circle", isDemo: true, joinedAt: now },
  ]);
  const rows = await db.insert(s.subscriptions).values([
    { userId: "maya", name: "StreamFlix", monthlyCents: 1599, lastUsedAt: new Date(now.getTime() - 2 * DAY) },
    { userId: "maya", name: "FitDaily", monthlyCents: 2499, lastUsedAt: new Date(now.getTime() - 70 * DAY) },
    { userId: "maya", name: "NewsLine", monthlyCents: 899, lastUsedAt: null },
    { userId: "jo", name: "GameHub", monthlyCents: 999, lastUsedAt: now },
  ]).returning();
  subIds = rows.map((r) => r.id);
});

describe("pure helpers", () => {
  it("looksUnused after 30 days or never", () => {
    expect(looksUnused(new Date(now.getTime() - 31 * DAY), now)).toBe(true);
    expect(looksUnused(new Date(now.getTime() - 5 * DAY), now)).toBe(false);
    expect(looksUnused(null, now)).toBe(true);
  });
  it("followThrough counts planned vs done, ignoring still-open plans in the rate", () => {
    expect(followThrough(["done", "done", "not_yet", "dropped", "planned"])).toEqual({ planned: 5, done: 2, notYet: 1, dropped: 1, open: 1, rate: 0.5 });
    expect(followThrough([]).rate).toBeNull();
  });
});

describe("review", () => {
  it("lists her active subscriptions with a monthly total and unused hints", async () => {
    const r = await subs.getReview(db, "maya", now);
    expect(r.items.map((i) => i.name)).toEqual(["FitDaily", "NewsLine", "StreamFlix"]);
    expect(r.monthlyTotalCents).toBe(1599 + 2499 + 899);
    expect(r.items.find((i) => i.name === "FitDaily")?.maybeUnused).toBe(true);
    expect(r.items.find((i) => i.name === "StreamFlix")?.maybeUnused).toBe(false);
  });
});

describe("cancel plans", () => {
  it("creates a plan with a due date and logs it", async () => {
    const r = await subs.createCancelPlan(db, "maya", subIds[1], 7, now);
    expect(r.ok).toBe(true);
    const review = await subs.getReview(db, "maya", now);
    expect(review.items.find((i) => i.name === "FitDaily")?.plan?.dueBy).toBe("2026-12-23");
    expect(await ev("cancel_plan_created")).toHaveLength(1);
  });

  it("one open plan per subscription; not someone else's; sane due window", async () => {
    await subs.createCancelPlan(db, "maya", subIds[1], 7, now);
    expect(await subs.createCancelPlan(db, "maya", subIds[1], 7, now)).toEqual({ ok: false, reason: "already_planned" });
    expect(await subs.createCancelPlan(db, "maya", subIds[3], 7, now)).toEqual({ ok: false, reason: "not_found" });
    expect(await subs.createCancelPlan(db, "maya", subIds[0], 0, now)).toEqual({ ok: false, reason: "bad_due" });
    expect(await subs.createCancelPlan(db, "maya", subIds[0], 45, now)).toEqual({ ok: false, reason: "bad_due" });
  });

  it("the next ritual asks 'did it happen?' for plans that are due", async () => {
    await subs.createCancelPlan(db, "maya", subIds[1], 3, now);
    await subs.createCancelPlan(db, "maya", subIds[2], 14, now);
    expect(await subs.getDuePlans(db, "maya", now)).toHaveLength(0);
    const later = new Date(now.getTime() + 4 * DAY);
    const due = await subs.getDuePlans(db, "maya", later);
    expect(due.map((d) => d.subscriptionName)).toEqual(["FitDaily"]);
  });

  it("'done' cancels the subscription and closes the plan", async () => {
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    const later = new Date(now.getTime() + 4 * DAY);
    await subs.checkPlan(db, "maya", id, "done", later);
    expect(await subs.getDuePlans(db, "maya", later)).toHaveLength(0);
    const [sub] = await db.select().from(s.subscriptions).where(eq(s.subscriptions.id, subIds[1]));
    expect(sub.status).toBe("cancelled");
    const [e] = await ev("cancel_plan_checked");
    expect(e.props).toMatchObject({ status: "done" });
  });

  it("'not yet' keeps it open and pushes it a week; 'changed my mind' drops it", async () => {
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    const later = new Date(now.getTime() + 4 * DAY);
    await subs.checkPlan(db, "maya", id, "not_yet", later);
    expect(await subs.getDuePlans(db, "maya", later)).toHaveLength(0);
    const weekOn = new Date(later.getTime() + 7 * DAY);
    expect(await subs.getDuePlans(db, "maya", weekOn)).toHaveLength(1);
    await subs.checkPlan(db, "maya", id, "dropped", weekOn);
    expect(await subs.getDuePlans(db, "maya", weekOn)).toHaveLength(0);
    const [sub] = await db.select().from(s.subscriptions).where(eq(s.subscriptions.id, subIds[1]));
    expect(sub.status).toBe("active");
  });

  it("can't check someone else's plan", async () => {
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    await expect(subs.checkPlan(db, "jo", id, "done", now)).rejects.toThrow();
  });

  it("reports her planned vs done", async () => {
    const a = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    const b = (await subs.createCancelPlan(db, "maya", subIds[2], 3, now)) as { ok: true; id: number };
    await subs.createCancelPlan(db, "maya", subIds[0], 3, now);
    await subs.checkPlan(db, "maya", a.id, "done", now);
    await subs.checkPlan(db, "maya", b.id, "not_yet", now);
    expect(await subs.getFollowThrough(db, "maya")).toMatchObject({ planned: 3, done: 1, notYet: 1, open: 1, rate: 0.5 });
  });
});

describe("plan state rules (Dee bug report)", () => {
  const dec14 = new Date("2026-12-14T15:00:00Z");
  const plansFor = (sid: number) => db.select().from(s.cancelPlans).where(eq(s.cancelPlans.subscriptionId, sid));

  it("bug 1: after 'I'm keeping it', no new plan can be made for that subscription", async () => {
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    await subs.checkPlan(db, "maya", id, "dropped", now);
    expect(await subs.createCancelPlan(db, "maya", subIds[1], 7, now)).toEqual({ ok: false, reason: "kept" });
    expect(await plansFor(subIds[1])).toHaveLength(1);
  });

  it("bug 1: an answered plan can't be answered again, and a closed plan never reopens", async () => {
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    await subs.checkPlan(db, "maya", id, "dropped", now);
    await expect(subs.checkPlan(db, "maya", id, "not_yet", now)).rejects.toThrow();
    expect((await plansFor(subIds[1]))[0].status).toBe("dropped");
  });

  it("bug 1: 'Did it happen?' never lists two plans for one subscription (the database refuses a second open one)", async () => {
    await db.insert(s.cancelPlans).values({ userId: "maya", subscriptionId: subIds[1], dueBy: "2026-12-01", status: "not_yet", createdAt: now });
    await expect(db.insert(s.cancelPlans).values({ userId: "maya", subscriptionId: subIds[1], dueBy: "2026-12-05", status: "planned", createdAt: now })).rejects.toThrow();
    const due = await subs.getDuePlans(db, "maya", now);
    expect(due.map((d) => d.subscriptionName)).toEqual(["FitDaily"]);
  });

  it("bug 2: the list and the card read the same plan; 'Plan to cancel' is hidden when open or kept", async () => {
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    const later = new Date(now.getTime() + 4 * DAY);
    const [due] = await subs.getDuePlans(db, "maya", later);
    let item = (await subs.getReview(db, "maya", later)).items.find((i) => i.id === subIds[1])!;
    expect(item.plan?.id).toBe(due.id);
    expect(item.canPlan).toBe(false);
    await subs.checkPlan(db, "maya", id, "dropped", later);
    item = (await subs.getReview(db, "maya", later)).items.find((i) => i.id === subIds[1])!;
    expect(item.plan).toBeNull();
    expect(item.kept).toBe(true);
    expect(item.canPlan).toBe(false);
    expect((await subs.getReview(db, "maya", later)).items.find((i) => i.id === subIds[2])!.canPlan).toBe(true);
  });

  it("bug 3: 'Followed through' counts only 'Yes, cancelled' plans whose subscription is really cancelled", async () => {
    // A 'done' plan on a subscription that's still active (bad data) must not count.
    await db.insert(s.cancelPlans).values({ userId: "maya", subscriptionId: subIds[0], dueBy: "2026-12-01", status: "done", createdAt: now });
    expect((await subs.getFollowThrough(db, "maya")).done).toBe(0);
    const { id } = (await subs.createCancelPlan(db, "maya", subIds[1], 3, now)) as { ok: true; id: number };
    await subs.checkPlan(db, "maya", id, "done", now);
    expect((await subs.getFollowThrough(db, "maya")).done).toBe(1);
  });

  it("bug 3: 'Plans made' counts subscriptions, not duplicate plan rows", async () => {
    await db.insert(s.cancelPlans).values([
      { userId: "maya", subscriptionId: subIds[1], dueBy: "2026-12-01", status: "dropped", createdAt: now },
      { userId: "maya", subscriptionId: subIds[1], dueBy: "2026-12-05", status: "planned", createdAt: now },
      { userId: "maya", subscriptionId: subIds[2], dueBy: "2026-12-05", status: "planned", createdAt: now },
    ]);
    expect((await subs.getFollowThrough(db, "maya")).planned).toBe(2);
  });

  it("bug 4: 'Not yet' on Dec 14 moves the plan to Dec 21, returns that date, and the list shows the same date", async () => {
    await db.insert(s.cancelPlans).values({ userId: "maya", subscriptionId: subIds[1], dueBy: "2026-12-13", status: "planned", createdAt: now });
    const [due] = await subs.getDuePlans(db, "maya", dec14);
    const r = await subs.checkPlan(db, "maya", due.id, "not_yet", dec14);
    expect(r).toEqual({ dueBy: "2026-12-21" });
    const item = (await subs.getReview(db, "maya", dec14)).items.find((i) => i.id === subIds[1])!;
    expect(item.plan?.dueBy).toBe("2026-12-21");
  });

  it("bug 4: the 'Not yet' reply names the real date instead of 'next week'", async () => {
    const { notYetReply } = await import("@/lib/subscriptions/cancel");
    expect(notYetReply("2026-12-21")).toBe("No problem. We'll ask again on Dec 21.");
  });
});

