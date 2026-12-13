/**
 * Deterministic synthetic data. No real people, no real money.
 *
 * Population: 5 switchable demo users (one circle) + SIM_PER_ARM synthetic circle users (circles of 5)
 * + SIM_PER_ARM synthetic solo users. 8 weeks of simulated behaviour ending at SEED_ANCHOR.
 * Demo personas are scripted and excluded from the research metrics.
 *
 * The circle/solo differences below are DELIBERATELY SEEDED so the research dashboard has
 * something to show. They are illustrative, not findings.
 */
import type { Db } from "@/lib/db/client";
import * as s from "@/lib/db/schema";
import type { EventName } from "@/lib/events";
import { and, eq } from "drizzle-orm";
import { isoWeek } from "@/lib/circle/streak";
import { LESSONS } from "@/content/lessons";
import { ingestLessons } from "@/lib/rag/ingest";
import { localEmbedder, type Embedder } from "@/lib/llm/embed";

export const SEED_ANCHOR = new Date("2026-12-06T20:00:00Z"); // a Sunday evening
export const WEEKS = 8;
/** Simulated participants per arm. Large enough that modest (3-8 pt) effects are estimable. */
export const SIM_PER_ARM = 500;
const DAY = 86_400_000;
export const DEMO_USER_IDS = ["maya", "priya", "jo", "rosa", "dee"] as const;

/** Seeded effect sizes, per cohort. Change here, dashboard follows. */
export const ARM = {
  circle: { ritual: 0.665, weeklyDecay: 0.02, churn: 0.032, cancelDone: 0.54, keep: 0.31, less: 0.29, pulseLift: 0.07 },
  solo: { ritual: 0.63, weeklyDecay: 0.025, churn: 0.037, cancelDone: 0.49, keep: 0.27, less: 0.27, pulseLift: 0.055 },
} as const;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** End of the simulated period. Fixed by default (deterministic tests); the CLI passes "now" so the live demo stays current. */
let anchor = SEED_ANCHOR;
export const weekStart = (w: number) => new Date(anchor.getTime() - (WEEKS - w) * 7 * DAY + DAY / 6);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const PALETTE = ["#ECE0C8", "#F5E8C0", "#9FB09A", "#E3D67E", "#E8E4D9"];
const FIRST = ["Ava", "Lena", "Sofia", "Nia", "Hana", "Iris", "Zoe", "Mira", "Tess", "Luz", "Kim", "Noor", "Ada", "Bea", "Cleo", "Dani", "Eve", "Fay", "Gia", "Ivy"];

const SUBS = [
  ["StreamFlix", 1599], ["TuneBox", 1099], ["FitDaily", 2499], ["CloudSpace", 299], ["NewsLine", 899],
  ["MealKit Plus", 5999], ["ReadMore", 1199], ["GameHub", 999],
] as const;

const GOAL_SETS: Array<Array<[string, number, number, boolean]>> = [
  [["Peace of mind fund", 600000, 210000, true], ["Lisbon trip", 180000, 45000, false]],
  [["Rainy day pot", 300000, 190000, true], ["New laptop", 140000, 30000, false]],
  [["Calm cushion", 450000, 80000, true]],
  [["Emergency fund", 900000, 520000, true], ["Sister's wedding", 120000, 60000, false]],
  [["First cushion", 100000, 12000, true], ["Course fees", 250000, 40000, false]],
];

const POSTS: Record<"one_small_thing" | "win" | "reflection", string[]> = {
  one_small_thing: [
    "This week I'm only checking my subscriptions. That's it. That's the thing.",
    "Turning on a small weekly transfer to my cushion pot. Tiny, but it's on.",
    "Going to open my banking app on Sunday instead of avoiding it.",
    "Packing lunch twice this week. Not every day, just twice.",
  ],
  win: [
    "Finally cancelled the gym app I hadn't opened since spring. Felt lighter.",
    "Didn't touch my rainy day pot when I wanted to. Proud of that one.",
    "Did the whole ritual without getting anxious. First time!",
    "Asked my partner to do a money check-in with me. We actually laughed.",
  ],
  reflection: [
    "The lesson on money brains made me realise I avoid looking when I'm stressed. Good to know it's normal.",
    "I liked the idea that automatic saving means one less decision. I'm tired of decisions.",
    "Never knew what a Roth IRA actually was. Still learning, but less scared of the word.",
    "The emergency fund lesson reframed it for me: it's for calm, not for crisis.",
  ],
};

const GRATITUDE = [
  "Showed up for my future self today, even when I didn't feel like it.",
  "Noticed I had more in my cushion than I thought.",
  "Talked money with a friend and it wasn't awkward.",
  "Cancelled something I wasn't using. Small win, big relief.",
  "Took ten minutes for this. That counts.",
];

type Ev = { userId: string; cohort: "circle" | "solo"; name: EventName; props: Record<string, unknown>; at: Date };

export async function seed(db: Db, opts: { embedder?: Embedder; anchor?: Date } = {}) {
  anchor = opts.anchor ?? SEED_ANCHOR;
  await ingestLessons(db, LESSONS, opts.embedder ?? localEmbedder);
  const r = rng(20261206);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const t0 = weekStart(0);

  // ---------- users & circles ----------
  const userRows: (typeof s.users.$inferInsert)[] = [];
  const DEMO_NAMES = ["Maya", "Priya", "Jo", "Rosa", "Dee"];
  DEMO_USER_IDS.forEach((id, i) =>
    userRows.push({ id, name: DEMO_NAMES[i], avatarColor: PALETTE[i], cohort: "circle", isDemo: true, joinedAt: t0 }),
  );
  for (let i = 0; i < SIM_PER_ARM; i++) userRows.push({ id: `c${i}`, name: `${FIRST[i % 20]} C${i}`, avatarColor: pick(PALETTE), cohort: "circle", joinedAt: t0 });
  for (let i = 0; i < SIM_PER_ARM; i++) userRows.push({ id: `s${i}`, name: `${FIRST[i % 20]} S${i}`, avatarColor: pick(PALETTE), cohort: "solo", joinedAt: t0 });
  await db.insert(s.users).values(userRows);

  const circleNames = ["Sunday Circle", ...Array.from({ length: SIM_PER_ARM / 5 }, (_, i) => `Circle ${i + 2}`)];
  const circles = await db.insert(s.circles).values(circleNames.map((name) => ({ name, createdAt: t0 }))).returning();
  const memberRows: (typeof s.circleMembers.$inferInsert)[] = DEMO_USER_IDS.map((userId, i) => ({
    circleId: circles[0].id, userId, role: i === 0 ? "host" : "member", joinedAt: t0,
  }));
  for (let i = 0; i < SIM_PER_ARM; i++) memberRows.push({ circleId: circles[1 + Math.floor(i / 5)].id, userId: `c${i}`, role: i % 5 === 0 ? "host" : "member", joinedAt: t0 });
  await db.insert(s.circleMembers).values(memberRows);

  // ---------- simulation ----------
  const evs: Ev[] = [];
  const demoWeeks = new Map<string, Array<{ week: number; completed: boolean; at: Date }>>();
  const demoCancel = new Map<string, Array<{ week: number; done: boolean }>>();
  const demoWithdraw = new Map<string, Array<{ week: number; outcome: "withdrew_full" | "withdrew_less" | "kept"; at: Date }>>();

  for (const u of userRows) {
    const arm = ARM[u.cohort];
    const isDemo = !!u.isDemo;
    const trait = (r() - 0.5) * 0.2; // per-user propensity
    let pendingCancel = false;
    let churned = false;
    for (let w = 0; w < WEEKS; w++) {
      if (!isDemo && w > 0 && r() < arm.churn) churned = true;
      if (churned) break;
      const day = (d: number) => new Date(Math.min(weekStart(w).getTime() + d * DAY, anchor.getTime() - 60_000));
      const at = day(r() * 6.5);
      const e = (name: EventName, props: Record<string, unknown> = {}, when = at) => evs.push({ userId: u.id, cohort: u.cohort, name, props, at: when });

      e("app_opened");
      const p = Math.max(0.05, arm.ritual + trait - arm.weeklyDecay * w);
      const started = isDemo || r() < p + 0.1;
      let completed = false;
      if (started) {
        e("ritual_started", { week: w });
        // Dee skips week 3 and this week (the nudge target); Rosa skips this week (the e2e ritual runner).
        completed = isDemo ? !((u.id === "dee" && w === 3) || ((u.id === "dee" || u.id === "rosa") && w === WEEKS - 1)) : r() < p / (p + 0.1);
        if (completed) {
          e("ritual_completed", { week: w, steps: 5 });
          const base = 2.4 + arm.pulseLift * w + trait * 3 + (r() - 0.5) * 1.6;
          e("pulse_answered", { score: Math.min(5, Math.max(1, Math.round(base))), week: w });
          e("gratitude_saved");
          if (r() < 0.6) e("small_thing_picked", { week: w });
        }
      }
      if (isDemo) (demoWeeks.get(u.id) ?? demoWeeks.set(u.id, []).get(u.id)!).push({ week: w, completed, at });

      if (pendingCancel) {
        const done = r() < arm.cancelDone + trait;
        e("cancel_plan_checked", { status: done ? "done" : "not_yet" }, day(0.5));
        if (isDemo) (demoCancel.get(u.id) ?? demoCancel.set(u.id, []).get(u.id)!).push({ week: w - 1, done });
        pendingCancel = false;
      }
      if (completed && r() < 0.3) {
        e("subscription_review_opened");
        e("cancel_plan_created", { dueInDays: 7 });
        pendingCancel = true;
      }

      if (r() < 0.12) {
        e("withdrawal_started");
        const x = r();
        const outcome = x < arm.keep ? "kept" : x < arm.keep + arm.less ? "withdrew_less" : "withdrew_full";
        e("withdrawal_paused", { outcome });
        if (isDemo) (demoWithdraw.get(u.id) ?? demoWithdraw.set(u.id, []).get(u.id)!).push({ week: w, outcome, at });
      }

      if (r() < 0.35) {
        e("lesson_started");
        if (r() < 0.7) e("lesson_completed");
      }

      if (u.cohort === "circle" && completed) {
        if (r() < 0.55) e("circle_post_created", { kind: pick(["one_small_thing", "win", "reflection"]) });
        if (r() < 0.7) e("circle_reaction");
        if (r() < 0.15) e("circle_nudge_sent");
      }
    }
  }

  for (let i = 0; i < evs.length; i += 1000) await db.insert(s.events).values(evs.slice(i, i + 1000));

  // ---------- demo users: concrete app state ----------
  for (const [i, id] of DEMO_USER_IDS.entries()) {
    const goals = await db.insert(s.goals).values(
      GOAL_SETS[i].map(([name, targetCents, balanceCents, isAutoPot]) => ({ userId: id, name, targetCents, balanceCents, isAutoPot })),
    ).returning();
    const pot = goals.find((g) => g.isAutoPot)!;
    await db.insert(s.autoTransfers).values({ userId: id, goalId: pot.id, amountCents: 2500, cadence: "weekly" });
    await db.insert(s.transactions).values(
      Array.from({ length: WEEKS }, (_, w) => ({ userId: id, goalId: pot.id, type: "deposit" as const, amountCents: 2500, at: weekStart(w) })),
    );

    // Enough subscriptions that, after her past cancellations, 3–4 are still active: no empty screen.
    const cancels = (demoCancel.get(id) ?? []).slice(0, SUBS.length);
    const doneCount = cancels.filter((c) => c.done).length + (id === "maya" ? 1 : 0); // Maya's open, due plan may get "done" in the demo
    const subCount = Math.min(SUBS.length, Math.max(4 + (i % 3), doneCount + 3), doneCount + 4);
    const subs = await db.insert(s.subscriptions).values(
      Array.from({ length: subCount }, (_, k) => {
        const [name, monthlyCents] = SUBS[(i * 2 + k) % SUBS.length];
        const daysAgo = k === 1 ? 70 + i * 5 : 2 + k;
        return { userId: id, name, monthlyCents, lastUsedAt: new Date(anchor.getTime() - daysAgo * DAY) };
      }),
    ).returning();

    // One plan per subscription, ever.
    for (const [k, c] of cancels.slice(0, subs.length).entries()) {
      const sub = subs[k];
      await db.insert(s.cancelPlans).values({
        userId: id, subscriptionId: sub.id, dueBy: isoDate(weekStart(c.week + 1)),
        status: c.done ? "done" : "not_yet", createdAt: weekStart(c.week), checkedAt: weekStart(c.week + 1),
      });
      if (c.done) await db.update(s.subscriptions).set({ status: "cancelled" }).where(eq(s.subscriptions.id, sub.id));
    }

    // Maya: one open plan that's due now, so the "Did it happen?" check-in is always demoable.
    if (id === "maya") {
      const open = new Set((await db.select({ sid: s.cancelPlans.subscriptionId }).from(s.cancelPlans)
        .where(eq(s.cancelPlans.userId, id))).map((x) => x.sid)); // any plan, not just open ones
      const active = await db.select().from(s.subscriptions).where(and(eq(s.subscriptions.userId, id), eq(s.subscriptions.status, "active")));
      const target = active.find((x) => !open.has(x.id));
      if (target) await db.insert(s.cancelPlans).values({
        userId: id, subscriptionId: target.id, dueBy: isoDate(new Date(anchor.getTime() - DAY)), status: "planned", createdAt: new Date(anchor.getTime() - 8 * DAY),
      });
    }

    for (const wd of demoWithdraw.get(id) ?? []) {
      const req = 10000;
      const final = wd.outcome === "kept" ? 0 : wd.outcome === "withdrew_less" ? 4000 : req;
      await db.insert(s.withdrawalAttempts).values({ userId: id, goalId: pot.id, requestedCents: req, finalCents: final, outcome: wd.outcome, at: wd.at });
    }

    for (const wk of demoWeeks.get(id) ?? []) {
      // Week keys are ISO Mondays, the same key the app looks up. A half-done ritual is history only:
      // if it falls in the current ISO week (anchor near a week boundary), leave this week open instead.
      const week = isoWeek(weekStart(wk.week));
      if (!wk.completed && week === isoWeek(anchor)) continue;
      const [rit] = await db.insert(s.rituals).values({
        userId: id, week, startedAt: wk.at,
        completedAt: wk.completed ? new Date(wk.at.getTime() + 9 * 60_000) : null, stepsDone: wk.completed ? 5 : 2,
      }).returning();
      if (wk.completed) {
        await db.insert(s.gratitudeEntries).values({ userId: id, ritualId: rit.id, text: GRATITUDE[(wk.week + i) % GRATITUDE.length], at: rit.completedAt! });
        await db.insert(s.weeklyActions).values({ userId: id, week, text: POSTS.one_small_thing[(wk.week + i) % 4], source: "ritual", done: wk.week < WEEKS - 1 && r() < 0.7 });
      }
    }

    await db.insert(s.journeySteps).values([1, 2, 3, 4].map((step) => ({ userId: id, step, completedAt: step <= 1 + (i % 4) ? weekStart(step) : null })));
  }

  // circle posts for the demo circle: a few per week, no money amounts
  const kinds = ["one_small_thing", "win", "reflection"] as const;
  const posts: (typeof s.circlePosts.$inferInsert)[] = [];
  for (let w = 0; w < WEEKS; w++) {
    for (const [i, id] of DEMO_USER_IDS.entries()) {
      if (r() < 0.45 && !(id === "dee" && w === WEEKS - 1)) {
        const kind = kinds[(w + i) % 3];
        posts.push({ circleId: circles[0].id, userId: id, kind, body: POSTS[kind][(w * 2 + i) % 4], at: new Date(weekStart(w).getTime() + (i + 1) * DAY) });
      }
    }
  }
  const inserted = await db.insert(s.circlePosts).values(posts).returning();
  const reacts: (typeof s.reactions.$inferInsert)[] = [];
  for (const p of inserted) for (const id of DEMO_USER_IDS) if (id !== p.userId && r() < 0.5) reacts.push({ postId: p.id, userId: id, emoji: pick(["👏", "💛", "🌱"]) });
  if (reacts.length) await db.insert(s.reactions).values(reacts);

  return { users: userRows.length, events: evs.length, posts: inserted.length };
}
