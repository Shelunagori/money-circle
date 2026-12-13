/** Synthetic monthly essentials used for runway (no real bank data in this POC). */
export const ESSENTIALS_CENTS = 250_000;

export interface ScoreInput { emergencyCents: number; autoSaving: boolean; unusedActiveSubs: number; openCancelPlans: number; ritualsLast4Weeks: number }
export interface ScorePart { key: "runway" | "automatic" | "subscriptions" | "ritual"; label: string; value: number; detail: string; next: string | null; href: string }

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

/** One score, split into parts she can act on. Equal weights; each part 0-100. */
export function computeScore(i: ScoreInput) {
  const months = i.emergencyCents / ESSENTIALS_CENTS;
  const unplanned = Math.max(0, i.unusedActiveSubs - i.openCancelPlans);
  const parts: ScorePart[] = [
    {
      key: "runway", label: "Emergency fund", value: clamp((months / 3) * 100), href: "/goals",
      detail: `${months.toFixed(1)} months of essentials`,
      next: months >= 3 ? null : "Even a small top-up to your cushion moves this.",
    },
    {
      key: "automatic", label: "Automatic saving", value: i.autoSaving ? 100 : 0, href: "/goals",
      detail: i.autoSaving ? "A transfer runs on its own" : "Nothing automatic yet",
      next: i.autoSaving ? null : "A small automatic transfer, like $25 a week, takes one decision off your plate.",
    },
    {
      key: "subscriptions", label: "Subscriptions", value: clamp(100 - 30 * i.unusedActiveSubs + 15 * Math.min(i.openCancelPlans, i.unusedActiveSubs)), href: "/subscriptions",
      detail: i.unusedActiveSubs === 0 ? "Everything here gets used" : `${i.unusedActiveSubs} not used lately${i.openCancelPlans ? `, ${i.openCancelPlans} with a plan` : ""}`,
      next: unplanned > 0 ? "Pick one you're not using and choose a date to cancel." : i.unusedActiveSubs > 0 ? "Your plan is set. We'll check in when it's due." : null,
    },
    {
      key: "ritual", label: "Weekly ritual", value: clamp((i.ritualsLast4Weeks / 4) * 100), href: "/ritual",
      detail: `${i.ritualsLast4Weeks} of the last 4 weeks`,
      next: i.ritualsLast4Weeks >= 4 ? null : "Ten calm minutes this week counts.",
    },
  ];
  const total = Math.round(parts.reduce((a, p) => a + p.value, 0) / parts.length);
  const label = total >= 80 ? "Growing strong" : total >= 60 ? "Steady and growing" : total >= 40 ? "Building momentum" : "Just getting started";
  return { total, label, parts };
}
