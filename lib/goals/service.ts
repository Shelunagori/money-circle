import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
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
  await db.insert(s.withdrawalAttempts).values({ userId, goalId, requestedCents, finalCents, outcome, at: now });
  if (finalCents > 0) {
    await db.insert(s.transactions).values({ userId, goalId, type: "withdraw", amountCents: finalCents, at: now });
    await db.update(s.goals).set({ balanceCents: sql`${s.goals.balanceCents} - ${finalCents}` }).where(eq(s.goals.id, goalId));
  }
  await logEvent(db, { userId, name: "withdrawal_paused", props: { goalId, outcome, requestedCents, finalCents }, at: now });
  return { ok: true, outcome, balanceCents: g.balanceCents - finalCents };
}
