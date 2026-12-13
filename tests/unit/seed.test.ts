import { describe, it, expect, beforeAll } from "vitest";
import { sql, eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import { seed, SEED_ANCHOR, DEMO_USER_IDS } from "@/db/seed";
import { EVENT_NAMES } from "@/lib/events";
import type { Db } from "@/lib/db/client";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
  await seed(db);
});

const count = async (t: any) => Number((await db.select({ n: sql<number>`count(*)` }).from(t))[0].n);

describe("seed", () => {
  it("creates 5 demo users, all in one circle", async () => {
    const demos = await db.select().from(s.users).where(eq(s.users.isDemo, true));
    expect(demos.map((u) => u.id).sort()).toEqual([...DEMO_USER_IDS].sort());
    const members = await db.select().from(s.circleMembers).where(sql`${s.circleMembers.userId} in ${DEMO_USER_IDS}`);
    expect(new Set(members.map((m) => m.circleId)).size).toBe(1);
    expect(members).toHaveLength(5);
  });

  it("creates a synthetic population split between circle and solo", async () => {
    const rows = await db.select({ cohort: s.users.cohort, n: sql<number>`count(*)` }).from(s.users).groupBy(s.users.cohort);
    const by = Object.fromEntries(rows.map((r) => [r.cohort, Number(r.n)]));
    expect(by.circle).toBeGreaterThanOrEqual(90);
    expect(by.solo).toBeGreaterThanOrEqual(90);
  });

  it("every circle has 3-5 active members", async () => {
    const rows = await db.select({ c: s.circleMembers.circleId, n: sql<number>`count(*)` }).from(s.circleMembers).groupBy(s.circleMembers.circleId);
    for (const r of rows) expect(Number(r.n)).toBeGreaterThanOrEqual(3), expect(Number(r.n)).toBeLessThanOrEqual(5);
    const solo = await db.select().from(s.circleMembers).innerJoin(s.users, eq(s.users.id, s.circleMembers.userId)).where(eq(s.users.cohort, "solo"));
    expect(solo).toHaveLength(0);
  });

  it("spans 8 weeks of events ending at the anchor, all with known names", async () => {
    const [r] = await db.select({ min: sql<string>`min(${s.events.at})`, max: sql<string>`max(${s.events.at})` }).from(s.events);
    const days = (new Date(r.max).getTime() - new Date(r.min).getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(7 * 7);
    expect(days).toBeLessThanOrEqual(8 * 7);
    expect(new Date(r.max).getTime()).toBeLessThanOrEqual(SEED_ANCHOR.getTime());
    const names = await db.selectDistinct({ n: s.events.name }).from(s.events);
    for (const { n } of names) expect(EVENT_NAMES).toContain(n);
    expect(names.map((x) => x.n)).toContain("pulse_answered");
  });

  it("gives every demo user goals, subscriptions, ritual history and gratitude", async () => {
    for (const id of DEMO_USER_IDS) {
      expect((await db.select().from(s.goals).where(eq(s.goals.userId, id))).length).toBeGreaterThan(0);
      expect((await db.select().from(s.subscriptions).where(eq(s.subscriptions.userId, id))).length).toBeGreaterThanOrEqual(3);
      expect((await db.select().from(s.rituals).where(eq(s.rituals.userId, id))).length).toBeGreaterThan(0);
    }
    expect(await count(s.gratitudeEntries)).toBeGreaterThan(0);
    expect(await count(s.circlePosts)).toBeGreaterThan(0);
  });

  it("never puts money amounts in seeded circle posts", async () => {
    const posts = await db.select().from(s.circlePosts);
    for (const p of posts) expect(p.body).not.toMatch(/\$\s?\d|\d+\s?(k|dollars)\b|salary|paycheck/i);
  });

  it("is deterministic", async () => {
    const db2 = await createTestDb();
    await seed(db2);
    const a = await db.select({ n: sql<number>`count(*)` }).from(s.events);
    const b = await db2.select({ n: sql<number>`count(*)` }).from(s.events);
    expect(a[0].n).toEqual(b[0].n);
  });
});

describe("seed: learn library", () => {
  it("ingests all lessons with embedded chunks", async () => {
    expect(await count(s.lessons)).toBe(5);
    expect(await count(s.lessonSteps)).toBe(25);
    const [r] = await db.select({ n: sql<number>`count(*)` }).from(s.lessonChunks).where(sql`${s.lessonChunks.embedding} is not null`);
    expect(Number(r.n)).toBeGreaterThanOrEqual(25);
  });
});

describe("seed: anchor + circle demo", () => {
  it("can anchor to any date (CLI uses now) and stays deterministic in shape", async () => {
    const db3 = await createTestDb();
    const anchor = new Date("2027-03-10T12:00:00Z");
    await seed(db3, { anchor });
    const [r] = await db3.select({ max: sql<string>`max(${s.events.at})` }).from(s.events);
    expect(new Date(r.max).getTime()).toBeLessThanOrEqual(anchor.getTime());
    expect(new Date(r.max).getTime()).toBeGreaterThan(anchor.getTime() - 7 * 86_400_000);
  });
  it("Dee has no check-in in the final week, so there's someone to nudge", async () => {
    const lastWeekStart = new Date(SEED_ANCHOR.getTime() - 7 * 86_400_000);
    const rit = await db.select().from(s.rituals).where(sql`${s.rituals.userId} = 'dee' and ${s.rituals.completedAt} >= ${lastWeekStart.toISOString()}`);
    const posts = await db.select().from(s.circlePosts).where(sql`${s.circlePosts.userId} = 'dee' and ${s.circlePosts.at} >= ${lastWeekStart.toISOString()}`);
    expect(rit.length + posts.length).toBe(0);
  });
  it("Rosa has this week's ritual still open (the e2e ritual runs as Rosa, leaving Dee to nudge)", async () => {
    const lastWeekStart = new Date(SEED_ANCHOR.getTime() - 7 * 86_400_000);
    const rit = await db.select().from(s.rituals).where(sql`${s.rituals.userId} = 'rosa' and ${s.rituals.completedAt} >= ${lastWeekStart.toISOString()}`);
    expect(rit).toHaveLength(0);
  });
});

describe("seed: phase 5 demo state", () => {
  it("Maya has an open cancel plan that's due, so 'Did it happen?' shows", async () => {
    const { getDuePlans } = await import("@/lib/subscriptions/service");
    const due = await getDuePlans(db, "maya", SEED_ANCHOR);
    expect(due.some((d) => d.status === "planned")).toBe(true);
  });
});

describe("seed cancel plans", () => {
  it("never seeds two open plans for one subscription", async () => {
    const rows = await db.select().from(s.cancelPlans).where(sql`${s.cancelPlans.status} in ('planned','not_yet')`);
    const sids = rows.map((r) => r.subscriptionId);
    expect(sids.length).toBe(new Set(sids).size);
  });

  it("never seeds more than one plan per subscription for demo users", async () => {
    const rows = await db.select().from(s.cancelPlans).where(sql`${s.cancelPlans.userId} in ${DEMO_USER_IDS}`);
    const sids = rows.map((r) => r.subscriptionId);
    expect(sids.length).toBe(new Set(sids).size);
  });

  it("every 'done' plan's subscription is cancelled", async () => {
    const rows = await db.select({ st: s.subscriptions.status }).from(s.cancelPlans)
      .innerJoin(s.subscriptions, eq(s.subscriptions.id, s.cancelPlans.subscriptionId)).where(eq(s.cancelPlans.status, "done"));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.st === "cancelled")).toBe(true);
  });

  it("no open plan points at a cancelled subscription", async () => {
    const rows = await db.select({ st: s.subscriptions.status }).from(s.cancelPlans)
      .innerJoin(s.subscriptions, eq(s.subscriptions.id, s.cancelPlans.subscriptionId)).where(sql`${s.cancelPlans.status} in ('planned','not_yet')`);
    expect(rows.every((r) => r.st === "active")).toBe(true);
  });
});

describe("seed: no empty demo screens", () => {
  it("every demo user has 3–4 active subscriptions (Rosa had 0)", async () => {
    for (const id of DEMO_USER_IDS) {
      const active = await db.select().from(s.subscriptions).where(sql`${s.subscriptions.userId} = ${id} and ${s.subscriptions.status} = 'active'`);
      expect(active.length, id).toBeGreaterThanOrEqual(3);
      expect(active.length, id).toBeLessThanOrEqual(4);
    }
  });

  it("every demo user has a goal with money in it", async () => {
    for (const id of DEMO_USER_IDS) {
      const goals = await db.select().from(s.goals).where(eq(s.goals.userId, id));
      expect(goals.some((g) => g.balanceCents > 0), id).toBe(true);
    }
  });
});

describe("seed: ritual weeks line up with the app's ISO weeks", () => {
  it("stores ritual and weekly-action weeks as ISO Mondays, whatever the anchor's weekday", async () => {
    const { isoWeek } = await import("@/lib/circle/streak");
    const dbW = await createTestDb();
    await seed(dbW, { anchor: new Date("2026-12-16T15:00:00Z") }); // a Wednesday
    const rows = [...await dbW.select({ w: s.rituals.week }).from(s.rituals), ...await dbW.select({ w: s.weeklyActions.week }).from(s.weeklyActions)];
    expect(rows.length).toBeGreaterThan(0);
    for (const { w } of rows) expect(isoWeek(new Date(`${w}T12:00:00Z`))).toBe(w);
  });

  it("on a Sunday evening, Rosa's ritual for this week still starts at step 1", async () => {
    const { isoWeek } = await import("@/lib/circle/streak");
    const sundayEve = new Date("2026-12-13T20:00:00Z");
    const db4 = await createTestDb();
    await seed(db4, { anchor: sundayEve });
    const rows = await db4.select().from(s.rituals).where(sql`${s.rituals.userId} = 'rosa' and ${s.rituals.week} = ${isoWeek(sundayEve)}`);
    expect(rows.every((r) => r.stepsDone === 0 && !r.completedAt)).toBe(true);
  });
});

