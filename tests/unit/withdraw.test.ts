import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import { pauseInfo, classifyWithdrawal } from "@/lib/goals/withdraw";
import * as goals from "@/lib/goals/service";
import type { Db } from "@/lib/db/client";

describe("pauseInfo", () => {
  const goal = { name: "Lisbon trip", targetCents: 200000, balanceCents: 50000, weeklyAutoCents: 2500 };
  it("shows where she is and where she'd be", () => {
    expect(pauseInfo(goal, 20000)).toEqual({
      goalName: "Lisbon trip", pctNow: 25, pctAfter: 15, weeksOfSaving: 8, leftAfterCents: 30000,
    });
  });
  it("caps at the balance and handles no auto-save", () => {
    expect(pauseInfo({ ...goal, weeklyAutoCents: 0 }, 99999999)).toMatchObject({ pctAfter: 0, weeksOfSaving: null, leftAfterCents: 0 });
  });
});

describe("classifyWithdrawal", () => {
  it.each([[10000, 10000, "withdrew_full"], [10000, 4000, "withdrew_less"], [10000, 0, "kept"]] as const)("%i → %i is %s", (req, fin, out) => {
    expect(classifyWithdrawal(req, fin)).toBe(out);
  });
});

describe("withdrawal flow", () => {
  let db: Db;
  let goalId: number;
  const now = new Date("2026-12-16T12:00:00Z");
  const ev = async (name: string) => db.select().from(s.events).where(eq(s.events.name, name));
  beforeEach(async () => {
    db = await createTestDb();
    await db.insert(s.users).values([
      { id: "maya", name: "Maya", avatarColor: "#fff", cohort: "circle", isDemo: true, joinedAt: now },
      { id: "jo", name: "Jo", avatarColor: "#fff", cohort: "solo", isDemo: true, joinedAt: now },
    ]);
    const [g] = await db.insert(s.goals).values({ userId: "maya", name: "Lisbon trip", targetCents: 200000, balanceCents: 50000, isAutoPot: true }).returning();
    goalId = g.id;
    await db.insert(s.autoTransfers).values({ userId: "maya", goalId, amountCents: 2500, cadence: "weekly" });
  });

  it("start returns the pause info and logs withdrawal_started", async () => {
    const r = await goals.startWithdrawal(db, "maya", goalId, 20000, now);
    expect(r).toMatchObject({ ok: true, info: { pctNow: 25, pctAfter: 15, weeksOfSaving: 8 } });
    expect(await ev("withdrawal_started")).toHaveLength(1);
  });

  it("never blocks: withdrawing the full amount goes through", async () => {
    const r = await goals.completeWithdrawal(db, "maya", goalId, 20000, 20000, now);
    expect(r).toEqual({ ok: true, outcome: "withdrew_full", balanceCents: 30000 });
    const [a] = await db.select().from(s.withdrawalAttempts);
    expect(a).toMatchObject({ requestedCents: 20000, finalCents: 20000, outcome: "withdrew_full" });
    expect((await db.select().from(s.transactions)).map((t) => [t.type, t.amountCents])).toEqual([["withdraw", 20000]]);
  });

  it("withdraw less and keep are tracked", async () => {
    expect(await goals.completeWithdrawal(db, "maya", goalId, 20000, 5000, now)).toMatchObject({ outcome: "withdrew_less" });
    expect((await goals.completeWithdrawal(db, "maya", goalId, 20000, 0, now))).toEqual({ ok: true, outcome: "kept", balanceCents: 45000 });
    expect(await db.select().from(s.transactions)).toHaveLength(1); // keeping moves no money
    expect((await ev("withdrawal_paused")).map((e) => e.props.outcome)).toEqual(["withdrew_less", "kept"]);
  });

  it("rejects impossible amounts (more than balance, more than asked, negative, someone else's goal)", async () => {
    expect(await goals.completeWithdrawal(db, "maya", goalId, 60000, 60000, now)).toEqual({ ok: false, reason: "more_than_balance" });
    expect(await goals.completeWithdrawal(db, "maya", goalId, 1000, 2000, now)).toEqual({ ok: false, reason: "bad_amount" });
    expect(await goals.completeWithdrawal(db, "maya", goalId, 1000, -5, now)).toEqual({ ok: false, reason: "bad_amount" });
    expect(await goals.completeWithdrawal(db, "jo", goalId, 1000, 1000, now)).toEqual({ ok: false, reason: "not_found" });
    expect(await goals.startWithdrawal(db, "maya", goalId, 0, now)).toEqual({ ok: false, reason: "bad_amount" });
  });
});
