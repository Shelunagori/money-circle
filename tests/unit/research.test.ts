import { describe, it, expect, beforeAll } from "vitest";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import { logEvent, type EventName } from "@/lib/events";
import { computeDashboard, getRecentEvents } from "@/lib/research/metrics";
import { seed, SIM_PER_ARM } from "@/db/seed";
import type { Db } from "@/lib/db/client";

const DAY = 86_400_000;
const start = new Date("2026-11-02T09:00:00Z");
const wk = (w: number, d = 1) => new Date(start.getTime() + ((w - 1) * 7 + d) * DAY);

describe("computeDashboard on a hand-built log", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createTestDb();
    await db.insert(s.users).values(["c1", "c2", "s1", "s2"].map((id) => ({
      id, name: id, avatarColor: "#fff", cohort: (id[0] === "c" ? "circle" : "solo") as "circle" | "solo", joinedAt: start,
    })));
    const e = (userId: string, name: EventName, at: Date, props: Record<string, unknown> = {}) => logEvent(db, { userId, name, at, props });
    await e("c1", "app_opened", start); // anchors study start
    // week 1: everyone active; c1, c2, s1 complete rituals
    for (const u of ["c1", "c2", "s1", "s2"]) await e(u, "ritual_started", wk(1));
    for (const u of ["c1", "c2", "s1"]) await e(u, "ritual_completed", wk(1, 2));
    // week 2: c1, c2, s1 active; only c1 completes
    for (const u of ["c1", "c2", "s1"]) await e(u, "app_opened", wk(2));
    await e("c1", "ritual_completed", wk(2, 2));
    // pulse
    await e("c1", "pulse_answered", wk(1, 2), { score: 3 }); await e("c2", "pulse_answered", wk(1, 2), { score: 5 });
    await e("s1", "pulse_answered", wk(1, 2), { score: 2 });
    await e("c1", "pulse_answered", wk(2, 2), { score: 4 });
    // cancel plans: circle 2/2 done, solo 1/3
    await e("c1", "cancel_plan_checked", wk(2), { status: "done" }); await e("c2", "cancel_plan_checked", wk(2), { status: "done" });
    await e("s1", "cancel_plan_checked", wk(2), { status: "done" }); await e("s1", "cancel_plan_checked", wk(2), { status: "not_yet" });
    await e("s2", "cancel_plan_checked", wk(1), { status: "dropped" });
    // withdrawals
    await e("c1", "withdrawal_paused", wk(1), { outcome: "kept" }); await e("c2", "withdrawal_paused", wk(2), { outcome: "withdrew_less" });
    await e("s1", "withdrawal_paused", wk(1), { outcome: "withdrew_full" });
  });

  it("counts cohorts and the study window", async () => {
    const d = await computeDashboard(db, { weeks: 2 });
    expect(d.cohorts).toEqual({ circle: 2, solo: 2 });
    expect(d.studyStart.toISOString()).toBe(start.toISOString());
  });

  it("ritual completion = completed user-weeks / cohort user-weeks", async () => {
    const d = await computeDashboard(db, { weeks: 2 });
    expect(d.ritual.circle).toMatchObject({ x: 3, n: 4 });
    expect(d.ritual.solo).toMatchObject({ x: 1, n: 4 });
    expect(d.ritual.byWeek).toEqual([{ week: 1, circle: 1, solo: 0.5 }, { week: 2, circle: 0.5, solo: 0 }]);
  });

  it("retention = share of the cohort active in each week", async () => {
    const d = await computeDashboard(db, { weeks: 2 });
    expect(d.retention.byWeek).toEqual([{ week: 1, circle: 1, solo: 1 }, { week: 2, circle: 1, solo: 0.5 }]);
    expect(d.retention.circle).toMatchObject({ x: 2, n: 2 });
    expect(d.retention.solo).toMatchObject({ x: 1, n: 2 });
  });

  it("cancel follow-through = done / checked", async () => {
    const d = await computeDashboard(db, { weeks: 2 });
    expect(d.cancel.circle).toMatchObject({ x: 2, n: 2 });
    expect(d.cancel.solo).toMatchObject({ x: 1, n: 3 });
  });

  it("withdrawal pause outcomes, and 'kept some or all' share", async () => {
    const d = await computeDashboard(db, { weeks: 2 });
    expect(d.withdrawal.circle.outcomes).toEqual({ kept: 1, withdrew_less: 1, withdrew_full: 0 });
    expect(d.withdrawal.circle.keptSome).toMatchObject({ x: 2, n: 2 });
    expect(d.withdrawal.solo.keptSome).toMatchObject({ x: 0, n: 1 });
  });

  it("weekly confidence pulse means per cohort", async () => {
    const d = await computeDashboard(db, { weeks: 2 });
    expect(d.pulse.byWeek).toEqual([{ week: 1, circle: 4, solo: 2 }, { week: 2, circle: 4, solo: null }]);
  });

  it("recent events read like an experiment log", async () => {
    const ev = await getRecentEvents(db, 3);
    expect(ev).toHaveLength(3);
    expect(Object.keys(ev[0]).sort()).toEqual(["at", "cohort", "id", "name", "props", "userId"]);
  });
});

describe("computeDashboard on the seed (modest, credible illustrative effects)", () => {
  it("excludes demo personas, uses the simulated arms only", async () => {
    const db = await createTestDb();
    await seed(db);
    const d = await computeDashboard(db);
    expect(d.weeks).toBe(8);
    expect(d.cohorts).toEqual({ circle: SIM_PER_ARM, solo: SIM_PER_ARM });
    expect(d.headlines.map((h) => h.key)).toEqual(["ritual", "retention", "cancel", "withdrawal", "pulse"]);

    // every proportion: circle ahead by a modest 3-8 points
    for (const h of d.headlines.filter((x) => x.kind === "proportion")) {
      expect(h.diff.diff!, h.key).toBeGreaterThanOrEqual(0.03);
      expect(h.diff.diff!, h.key).toBeLessThanOrEqual(0.08);
    }
    // confidence: small positive shift on a 1-5 scale, not distinguishable from zero
    const pulse = d.headlines.find((h) => h.key === "pulse")!;
    expect(pulse.diff.diff!).toBeGreaterThan(0);
    expect(pulse.diff.diff!).toBeLessThan(0.3);
    expect(pulse.diff.significant).toBe(false);
    // and at least one behavioural metric is not distinguishable from zero either
    expect(d.headlines.filter((h) => h.kind === "proportion" && !h.diff.significant).length).toBeGreaterThanOrEqual(1);
  }, 120_000);
});
