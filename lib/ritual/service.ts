import { and, desc, eq, lt } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import { logEvent } from "@/lib/events";
import { inTx } from "@/lib/db/tx";
import { isoWeek } from "@/lib/circle/streak";
import { RITUAL_STEPS } from "./steps";

async function own(db: Db, userId: string, ritualId: number) {
  const [r] = await db.select().from(s.rituals).where(and(eq(s.rituals.id, ritualId), eq(s.rituals.userId, userId)));
  if (!r) throw new Error("Ritual not found");
  return r;
}

/** One ritual per person per week; reopening continues it. */
export async function startRitual(db: Db, userId: string, now = new Date()) {
  const week = isoWeek(now);
  const [existing] = await db.select().from(s.rituals).where(and(eq(s.rituals.userId, userId), eq(s.rituals.week, week)));
  if (existing) return existing;
  const [r] = await db.insert(s.rituals).values({ userId, week, startedAt: now, stepsDone: 0 }).returning();
  await logEvent(db, { userId, name: "ritual_started", props: { week }, at: now });
  return r;
}

export async function getThisWeeksRitual(db: Db, userId: string, now = new Date()) {
  const [r] = await db.select().from(s.rituals).where(and(eq(s.rituals.userId, userId), eq(s.rituals.week, isoWeek(now))));
  return r ?? null;
}

export async function completeStep(db: Db, userId: string, ritualId: number, step: number, now = new Date()) {
  const r = await own(db, userId, ritualId);
  if (!Number.isInteger(step) || step < 1 || step > RITUAL_STEPS.length) throw new Error("Bad step");
  if (step > r.stepsDone) await db.update(s.rituals).set({ stepsDone: step }).where(eq(s.rituals.id, ritualId));
  await logEvent(db, { userId, name: "ritual_step_completed", props: { step, key: RITUAL_STEPS[step - 1].key }, at: now });
}

export async function answerPulse(db: Db, userId: string, ritualId: number, score: number, now = new Date()) {
  const r = await own(db, userId, ritualId);
  await logEvent(db, { userId, name: "pulse_answered", props: { score, week: r.week }, at: now });
}

export async function pickSmallThing(db: Db, userId: string, ritualId: number, text: string, now = new Date()) {
  const r = await own(db, userId, ritualId);
  const t = text.trim().slice(0, 120);
  if (!t) throw new Error("Pick something");
  await inTx(db, async (tx) => {
    await tx.delete(s.weeklyActions).where(and(eq(s.weeklyActions.userId, userId), eq(s.weeklyActions.week, r.week), eq(s.weeklyActions.source, "ritual")));
    await tx.insert(s.weeklyActions).values({ userId, week: r.week, text: t, source: "ritual", done: false });
    await logEvent(tx, { userId, name: "small_thing_picked", props: { text: t }, at: now });
  });
}

export async function finishRitual(db: Db, userId: string, ritualId: number, gratitude: string, now = new Date()) {
  const r = await own(db, userId, ritualId);
  const g = gratitude.trim();
  if (!g) throw new Error("A few words of gratitude finish the ritual");
  await inTx(db, async (tx) => {
    await tx.update(s.rituals).set({ completedAt: r.completedAt ?? now, stepsDone: RITUAL_STEPS.length }).where(eq(s.rituals.id, ritualId));
    await tx.insert(s.gratitudeEntries).values({ userId, ritualId, text: g.slice(0, 500), at: now });
    await logEvent(tx, { userId, name: "gratitude_saved", props: { ritualId }, at: now });
    if (!r.completedAt) await logEvent(tx, { userId, name: "ritual_completed", props: { week: r.week, steps: RITUAL_STEPS.length }, at: now });
  });
}

/** The most recent small thing from an earlier week: what step 2 asks about. */
export async function getLastSmallThing(db: Db, userId: string, now = new Date()) {
  const [a] = await db.select().from(s.weeklyActions)
    .where(and(eq(s.weeklyActions.userId, userId), lt(s.weeklyActions.week, isoWeek(now))))
    .orderBy(desc(s.weeklyActions.week)).limit(1);
  return a ?? null;
}

export async function getThisWeeksSmallThing(db: Db, userId: string, now = new Date()) {
  const [a] = await db.select().from(s.weeklyActions).where(and(eq(s.weeklyActions.userId, userId), eq(s.weeklyActions.week, isoWeek(now))));
  return a ?? null;
}

export async function markSmallThingDone(db: Db, userId: string, actionId: number, now = new Date()) {
  const [a] = await db.select().from(s.weeklyActions).where(and(eq(s.weeklyActions.id, actionId), eq(s.weeklyActions.userId, userId)));
  if (!a) throw new Error("Not found");
  await db.update(s.weeklyActions).set({ done: true }).where(eq(s.weeklyActions.id, actionId));
  await logEvent(db, { userId, name: "small_thing_done", props: { actionId }, at: now });
}

export async function getGratitude(db: Db, userId: string) {
  return db.select().from(s.gratitudeEntries).where(eq(s.gratitudeEntries.userId, userId)).orderBy(desc(s.gratitudeEntries.at));
}
