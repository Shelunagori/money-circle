export const NUDGES_PER_PERSON_PER_WEEK = 2;

export type NudgeCheck =
  | { ok: true }
  | { ok: false; reason: "self" | "already_checked_in" | "already_nudged" | "enough_nudges" | "not_in_circle" | "daily_limit" };

export function canNudge(a: { from: string; to: string; targetCheckedIn: boolean; sentThisWeek: { from: string; to: string }[] }): NudgeCheck {
  if (a.from === a.to) return { ok: false, reason: "self" };
  if (a.targetCheckedIn) return { ok: false, reason: "already_checked_in" };
  const toTarget = a.sentThisWeek.filter((n) => n.to === a.to);
  if (toTarget.some((n) => n.from === a.from)) return { ok: false, reason: "already_nudged" };
  if (toTarget.length >= NUDGES_PER_PERSON_PER_WEEK) return { ok: false, reason: "enough_nudges" };
  return { ok: true };
}

/** What the recipient sees. Warm, no pressure, no mention of streaks or missing anything. */
export const NUDGE_TEXT = (fromName: string) => `${fromName} is thinking of you. The circle is here whenever you feel like dropping in.`;
