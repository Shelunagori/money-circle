import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import * as s from "@/lib/db/schema";
import { RITUAL_STEPS, SMALL_THINGS } from "@/lib/ritual/steps";
import * as ritual from "@/lib/ritual/service";
import type { Db } from "@/lib/db/client";

const now = new Date("2026-12-16T12:00:00Z");
let db: Db;
const ev = async (name: string) => db.select().from(s.events).where(eq(s.events.name, name));

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(s.users).values({ id: "maya", name: "Maya", avatarColor: "#fff", cohort: "circle", isDemo: true, joinedAt: now });
});

describe("ritual steps", () => {
  it("has 5 steps, each explaining why, ending on gratitude", () => {
    expect(RITUAL_STEPS).toHaveLength(5);
    for (const st of RITUAL_STEPS) expect(st.why.length).toBeGreaterThan(20);
    for (const st of RITUAL_STEPS) { expect(st.line.length).toBeGreaterThan(10); expect(st.line.length).toBeLessThanOrEqual(70); }
    expect(RITUAL_STEPS.at(-1)!.key).toBe("gratitude");
    expect(RITUAL_STEPS[0].key).toBe("look");
  });
  it("offers a few small things to pick from", () => {
    expect(SMALL_THINGS.length).toBeGreaterThanOrEqual(3);
  });
});

describe("ritual service", () => {
  it("start is idempotent within a week", async () => {
    const a = await ritual.startRitual(db, "maya", now);
    const b = await ritual.startRitual(db, "maya", new Date(now.getTime() + 3600_000));
    expect(a.id).toBe(b.id);
    expect(await ev("ritual_started")).toHaveLength(1);
  });

  it("records step progress and the pulse (1-5)", async () => {
    const r = await ritual.startRitual(db, "maya", now);
    await ritual.completeStep(db, "maya", r.id, 1, now);
    await ritual.answerPulse(db, "maya", r.id, 4, now);
    const [row] = await db.select().from(s.rituals);
    expect(row.stepsDone).toBe(1);
    const [p] = await ev("pulse_answered");
    expect(p.props).toMatchObject({ score: 4 });
    await expect(ritual.answerPulse(db, "maya", r.id, 9, now)).rejects.toThrow();
  });

  it("picking one small thing saves this week's action", async () => {
    const r = await ritual.startRitual(db, "maya", now);
    await ritual.pickSmallThing(db, "maya", r.id, "Check my subscriptions", now);
    const [a] = await db.select().from(s.weeklyActions);
    expect(a).toMatchObject({ text: "Check my subscriptions", source: "ritual", done: false, week: "2026-12-14" });
    await ritual.pickSmallThing(db, "maya", r.id, "Turn on a small auto-save", now);
    expect(await db.select().from(s.weeklyActions)).toHaveLength(1); // replaced, still one per week
  });

  it("finishing requires a gratitude note, saves it and completes the ritual", async () => {
    const r = await ritual.startRitual(db, "maya", now);
    await expect(ritual.finishRitual(db, "maya", r.id, "  ", now)).rejects.toThrow();
    await ritual.finishRitual(db, "maya", r.id, "Showed up for future me.", now);
    const [row] = await db.select().from(s.rituals);
    expect(row.completedAt).not.toBeNull();
    expect(row.stepsDone).toBe(5);
    expect((await db.select().from(s.gratitudeEntries))[0].text).toBe("Showed up for future me.");
    expect(await ev("ritual_completed")).toHaveLength(1);
    expect(await ev("gratitude_saved")).toHaveLength(1);
  });

  it("reports last week's small thing so the ritual can ask about it, and marks it done", async () => {
    const lastWeek = new Date(now.getTime() - 7 * 86_400_000);
    const r0 = await ritual.startRitual(db, "maya", lastWeek);
    await ritual.pickSmallThing(db, "maya", r0.id, "Pack lunch twice", lastWeek);
    const prev = await ritual.getLastSmallThing(db, "maya", now);
    expect(prev?.text).toBe("Pack lunch twice");
    await ritual.markSmallThingDone(db, "maya", prev!.id, now);
    expect((await ritual.getLastSmallThing(db, "maya", now))?.done).toBe(true);
    expect(await ev("small_thing_done")).toHaveLength(1);
  });

  it("can't touch someone else's ritual", async () => {
    await db.insert(s.users).values({ id: "jo", name: "Jo", avatarColor: "#fff", cohort: "solo", isDemo: true, joinedAt: now });
    const r = await ritual.startRitual(db, "maya", now);
    await expect(ritual.completeStep(db, "jo", r.id, 1, now)).rejects.toThrow();
  });
});
