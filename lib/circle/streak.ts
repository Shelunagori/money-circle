const DAY = 86_400_000;

/** Monday (UTC) of the week containing d, as YYYY-MM-DD. */
export function isoWeek(d: Date): string {
  const day = (d.getUTCDay() + 6) % 7; // Mon=0
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - day * DAY);
  return monday.toISOString().slice(0, 10);
}

/**
 * Group streak: consecutive weeks in which at least half the circle checked in.
 * It belongs to the group, never to one person. The current week only adds once it's met;
 * an unfinished current week never breaks it.
 */
export function groupStreak(checkins: { userId: string; at: Date }[], members: string[], now: Date) {
  const needed = Math.ceil(members.length / 2);
  const memberSet = new Set(members);
  const byWeek = new Map<string, Set<string>>();
  for (const c of checkins) {
    if (!memberSet.has(c.userId)) continue;
    const w = isoWeek(c.at);
    (byWeek.get(w) ?? byWeek.set(w, new Set()).get(w)!).add(c.userId);
  }
  const met = (w: string) => needed > 0 && (byWeek.get(w)?.size ?? 0) >= needed;
  const current = isoWeek(now);
  let streak = met(current) ? 1 : 0;
  let cursor = new Date(Date.parse(`${current}T00:00:00Z`) - 7 * DAY);
  while (met(isoWeek(cursor))) { streak++; cursor = new Date(cursor.getTime() - 7 * DAY); }
  const checkedIn = members.filter((m) => byWeek.get(current)?.has(m));
  return { streak, thisWeek: { checkedIn, needed, met: met(current) } };
}
