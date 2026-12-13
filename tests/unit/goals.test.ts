import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import * as goals from "@/lib/goals/service";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
let db: Db;
beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values({ id: "maya", name: "Maya", avatarColor: "#fff", cohort: "circle", isDemo: true, joinedAt: now });
});

describe("goals", () => {
  it("creates a goal with a name and a target, logs goal_created", async () => {
    const r = await goals.createGoal(db, "maya", { name: "New bike", targetCents: 60000 });
    expect(r.ok).toBe(true);
    expect((await goals.getGoals(db, "maya"))[0]).toMatchObject({ name: "New bike", targetCents: 60000, balanceCents: 0 });
    expect(await db.select().from(s.events).where(eq(s.events.name, "goal_created"))).toHaveLength(1);
  });
  it("validates name and target", async () => {
    expect(await goals.createGoal(db, "maya", { name: " ", targetCents: 100 })).toEqual({ ok: false, reason: "name" });
    expect(await goals.createGoal(db, "maya", { name: "x", targetCents: 0 })).toEqual({ ok: false, reason: "target" });
  });
  it("sets (and replaces) a mock automatic transfer", async () => {
    const g = (await goals.createGoal(db, "maya", { name: "Cushion", targetCents: 100000 })) as { ok: true; id: number };
    await goals.setAutoTransfer(db, "maya", g.id, { amountCents: 2500, cadence: "weekly" });
    await goals.setAutoTransfer(db, "maya", g.id, { amountCents: 5000, cadence: "monthly" });
    const [got] = await goals.getGoals(db, "maya");
    expect(got.auto).toMatchObject({ amountCents: 5000, cadence: "monthly" });
    expect(await db.select().from(s.autoTransfers)).toHaveLength(1);
    expect(await db.select().from(s.events).where(eq(s.events.name, "auto_transfer_set"))).toHaveLength(2);
  });
  it("only preset amounts and known cadences; only your own goals", async () => {
    const g = (await goals.createGoal(db, "maya", { name: "Cushion", targetCents: 100000 })) as { ok: true; id: number };
    await expect(goals.setAutoTransfer(db, "maya", g.id, { amountCents: 1234, cadence: "weekly" })).rejects.toThrow();
    await expect(goals.setAutoTransfer(db, "maya", g.id, { amountCents: 2500, cadence: "daily" as never })).rejects.toThrow();
    await db.insert(s.users).values({ id: "jo", name: "Jo", avatarColor: "#fff", cohort: "solo", isDemo: true, joinedAt: now });
    await expect(goals.setAutoTransfer(db, "jo", g.id, { amountCents: 2500, cadence: "weekly" })).rejects.toThrow();
  });
});
