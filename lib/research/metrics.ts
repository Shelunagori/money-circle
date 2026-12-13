import { and, desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { events, users } from "@/lib/db/schema";
import { diffMeans, diffProps, meanCI, wilson } from "./stats";

type Cohort = "circle" | "solo";
const COHORTS: Cohort[] = ["circle", "solo"];
const DAY = 86_400_000;
type Count = { x: number; n: number };
type Series = { week: number; circle: number | null; solo: number | null };

/**
 * Every metric is computed from the event log only, so the dashboard reads like an A/B readout:
 * arm = the cohort stamped on each event; week = 7-day bucket from the first event in the log.
 */
export async function computeDashboard(db: Db, opts: { weeks?: number } = {}) {
  const weeks = opts.weeks ?? 8;
  // Scripted demo personas (switchable in the app) are excluded: they aren't simulated participants.
  const cohortRows = await db.select({ cohort: users.cohort, n: sql<number>`count(*)` }).from(users).where(eq(users.isDemo, false)).groupBy(users.cohort);
  const cohorts = { circle: 0, solo: 0 };
  for (const r of cohortRows) cohorts[r.cohort] = Number(r.n);

  const rows = await db.select({ userId: events.userId, cohort: events.cohort, name: events.name, props: events.props, at: events.at })
    .from(events).innerJoin(users, and(eq(users.id, events.userId), eq(users.isDemo, false)));
  const studyStart = new Date(Math.min(...rows.map((r) => r.at.getTime())));
  const weekOf = (d: Date) => Math.floor((d.getTime() - studyStart.getTime()) / (7 * DAY)) + 1;
  const inWindow = rows.filter((r) => { const w = weekOf(r.at); return w >= 1 && w <= weeks; });

  const usersWhere = (name: string, cohort: Cohort, week: number) =>
    new Set(inWindow.filter((r) => (name === "*" || r.name === name) && r.cohort === cohort && weekOf(r.at) === week).map((r) => r.userId));
  const weeksList = Array.from({ length: weeks }, (_, i) => i + 1);
  const series = (f: (c: Cohort, w: number) => number | null): Series[] => weeksList.map((week) => ({ week, circle: f("circle", week), solo: f("solo", week) }));

  // Ritual completion: completed user-weeks / cohort user-weeks
  const ritual = Object.fromEntries(COHORTS.map((c) => [c, { x: weeksList.reduce((a, w) => a + usersWhere("ritual_completed", c, w).size, 0), n: cohorts[c] * weeks }])) as Record<Cohort, Count>;
  const ritualByWeek = series((c, w) => (cohorts[c] ? usersWhere("ritual_completed", c, w).size / cohorts[c] : null));

  // Retention: share of the cohort with any event in the week; headline = final week
  const retentionByWeek = series((c, w) => (cohorts[c] ? usersWhere("*", c, w).size / cohorts[c] : null));
  const retention = Object.fromEntries(COHORTS.map((c) => [c, { x: usersWhere("*", c, weeks).size, n: cohorts[c] }])) as Record<Cohort, Count>;

  // Cancel follow-through: done / checked
  const cancel = Object.fromEntries(COHORTS.map((c) => {
    const checked = inWindow.filter((r) => r.name === "cancel_plan_checked" && r.cohort === c);
    return [c, { x: checked.filter((r) => r.props.status === "done").length, n: checked.length }];
  })) as Record<Cohort, Count>;

  // Withdrawal pause outcomes
  const withdrawal = Object.fromEntries(COHORTS.map((c) => {
    const w = inWindow.filter((r) => r.name === "withdrawal_paused" && r.cohort === c);
    const k = (o: string) => w.filter((r) => r.props.outcome === o).length;
    const outcomes = { kept: k("kept"), withdrew_less: k("withdrew_less"), withdrew_full: k("withdrew_full") };
    return [c, { outcomes, keptSome: { x: outcomes.kept + outcomes.withdrew_less, n: w.length } }];
  })) as Record<Cohort, { outcomes: { kept: number; withdrew_less: number; withdrew_full: number }; keptSome: Count }>;

  // Weekly confidence pulse (1-5)
  const pulseScores = (c: Cohort, w: number) => inWindow.filter((r) => r.name === "pulse_answered" && r.cohort === c && weekOf(r.at) === w).map((r) => Number(r.props.score));
  const pulseByWeek = series((c, w) => meanCI(pulseScores(c, w)).mean);
  const lastPulse = { circle: pulseScores("circle", weeks), solo: pulseScores("solo", weeks) };

  const prop = (key: string, label: string, def: string, d: Record<Cohort, Count>) => ({
    key, label, definition: def, kind: "proportion" as const,
    circle: wilson(d.circle.x, d.circle.n), solo: wilson(d.solo.x, d.solo.n), diff: diffProps(d.circle, d.solo),
  });
  const headlines = [
    prop("ritual", "Ritual completion", "Completed rituals ÷ cohort user-weeks", ritual),
    prop("retention", `Active in week ${weeks}`, `Share of the cohort with any event in week ${weeks}`, retention),
    prop("cancel", "Cancel follow-through", "Cancel plans marked done ÷ plans checked", cancel),
    prop("withdrawal", "Kept some or all", "Withdrawal pauses ending in keep or withdraw-less ÷ all pauses", { circle: withdrawal.circle.keptSome, solo: withdrawal.solo.keptSome }),
    {
      key: "pulse", label: `Confidence, week ${weeks}`, definition: "Mean answer to “How confident did you feel about money this week?” (1–5)", kind: "mean" as const,
      circle: meanCI(lastPulse.circle), solo: meanCI(lastPulse.solo), diff: diffMeans(lastPulse.circle, lastPulse.solo),
    },
  ];

  return {
    weeks, studyStart, cohorts, totalEvents: rows.length,
    ritual: { ...ritual, byWeek: ritualByWeek },
    retention: { ...retention, byWeek: retentionByWeek },
    cancel, withdrawal,
    pulse: { byWeek: pulseByWeek },
    headlines,
  };
}

export type Dashboard = Awaited<ReturnType<typeof computeDashboard>>;

export async function getRecentEvents(db: Db, limit = 20) {
  return db.select({ id: events.id, userId: events.userId, cohort: events.cohort, name: events.name, props: events.props, at: events.at })
    .from(events).orderBy(desc(events.at), desc(events.id)).limit(limit);
}
