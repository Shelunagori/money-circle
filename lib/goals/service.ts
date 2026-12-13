import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
import { inTx } from "@/lib/db/tx";
import { classifyWithdrawal, pauseInfo, type WithdrawOutcome } from "./withdraw";

async function loadGoal(db: Db, userId: string, goalId: number) {
  const [g] = await db.select().from(s.goals).where(and(eq(s.goals.id, goalId), eq(s.goals.userId, userId)));
  if (!g) return null;
  const [t] = await db.select({ c: s.autoTransfers.amountCents }).from(s.autoTransfers)
    .where(and(eq(s.autoTransfers.goalId, goalId), eq(s.autoTransfers.active, true), eq(s.autoTransfers.cadence, "weekly")));
  return { ...g, weeklyAutoCents: t?.c ?? 0 };
}

export async function getGoals(db: Db, userId: string) {
  const rows = await db.select().from(s.goals).where(eq(s.goals.userId, userId)).orderBy(s.goals.id);
  const transfers = await db.select().from(s.autoTransfers).where(and(eq(s.autoTransfers.userId, userId), eq(s.autoTransfers.active, true)));
  return rows.map((g) => ({ ...g, auto: transfers.find((t) => t.goalId === g.id) ?? null }));
}

export const getGoal = loadGoal;

export async function startWithdrawal(db: Db, userId: string, goalId: number, amountCents: number, now = new Date()) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) return { ok: false as const, reason: "bad_amount" as const };
  const g = await loadGoal(db, userId, goalId);
  if (!g) return { ok: false as const, reason: "not_found" as const };
  await logEvent(db, { userId, name: "withdrawal_started", props: { goalId, requestedCents: amountCents }, at: now });
  return { ok: true as const, info: pauseInfo(g, amountCents), balanceCents: g.balanceCents };
}

export type CompleteResult =
  | { ok: true; outcome: WithdrawOutcome; balanceCents: number }
  | { ok: false; reason: "not_found" | "bad_amount" | "more_than_balance" };

/** Never blocks a valid withdrawal. Records requested vs final so the pause's effect can be measured. */
export async function completeWithdrawal(db: Db, userId: string, goalId: number, requestedCents: number, finalCents: number, now = new Date()): Promise<CompleteResult> {
  const g = await loadGoal(db, userId, goalId);
  if (!g) return { ok: false, reason: "not_found" };
  if (![requestedCents, finalCents].every(Number.isInteger) || requestedCents <= 0 || finalCents < 0 || finalCents > requestedCents) return { ok: false, reason: "bad_amount" };
  if (finalCents > g.balanceCents) return { ok: false, reason: "more_than_balance" };

  const outcome = classifyWithdrawal(requestedCents, finalCents);
  await inTx(db, async (tx) => {
    await tx.insert(s.withdrawalAttempts).values({ userId, goalId, requestedCents, finalCents, outcome, at: now });
    if (finalCents > 0) {
      await tx.insert(s.transactions).values({ userId, goalId, type: "withdraw", amountCents: finalCents, at: now });
      await tx.update(s.goals).set({ balanceCents: sql`${s.goals.balanceCents} - ${finalCents}` }).where(eq(s.goals.id, goalId));
    }
    await logEvent(tx, { userId, name: "withdrawal_paused", props: { goalId, outcome, requestedCents, finalCents }, at: now });
  });
  return { ok: true, outcome, balanceCents: g.balanceCents - finalCents };
}

// ---------- create + automatic saving ----------

export const AUTO_AMOUNTS = [2500, 5000, 10000, 25000] as const;
export const CADENCES = ["weekly", "biweekly", "monthly"] as const;

export async function createGoal(db: Db, userId: string, input: { name: string; targetCents: number }) {
  const name = input.name.trim().slice(0, 40);
  if (!name) return { ok: false as const, reason: "name" as const };
  if (!Number.isInteger(input.targetCents) || input.targetCents <= 0 || input.targetCents > 10_000_000) return { ok: false as const, reason: "target" as const };
  const [g] = await db.insert(s.goals).values({ userId, name, targetCents: input.targetCents, balanceCents: 0 }).returning({ id: s.goals.id });
  await logEvent(db, { userId, name: "goal_created", props: { goalId: g.id, targetCents: input.targetCents } });
  return { ok: true as const, id: g.id };
}

/** Mock recurring transfer ("Invest $25 weekly"). No money moves; one transfer per goal. */
export async function setAutoTransfer(db: Db, userId: string, goalId: number, t: { amountCents: number; cadence: (typeof CADENCES)[number] }) {
  if (!(AUTO_AMOUNTS as readonly number[]).includes(t.amountCents)) throw new Error("Pick one of the preset amounts");
  if (!(CADENCES as readonly string[]).includes(t.cadence)) throw new Error("Unknown cadence");
  const [g] = await db.select().from(s.goals).where(and(eq(s.goals.id, goalId), eq(s.goals.userId, userId)));
  if (!g) throw new Error("Goal not found");
  await inTx(db, async (tx) => {
    await tx.delete(s.autoTransfers).where(eq(s.autoTransfers.goalId, goalId));
    await tx.insert(s.autoTransfers).values({ userId, goalId, amountCents: t.amountCents, cadence: t.cadence, active: true });
    await logEvent(tx, { userId, name: "auto_transfer_set", props: { goalId, ...t } });
  });
}
