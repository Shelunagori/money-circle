const DAY = 86_400_000;
export const UNUSED_AFTER_DAYS = 30;
export type PlanStatus = "planned" | "done" | "not_yet" | "dropped";

export const looksUnused = (lastUsedAt: Date | null, now: Date) => !lastUsedAt || now.getTime() - lastUsedAt.getTime() > UNUSED_AFTER_DAYS * DAY;

/** Planned vs done. Rate = done / (plans that have had their check-in), so open plans don't drag it down. */
export function followThrough(statuses: PlanStatus[]) {
  const c = (x: PlanStatus) => statuses.filter((st) => st === x).length;
  const done = c("done"), notYet = c("not_yet"), dropped = c("dropped"), open = c("planned");
  const checked = done + notYet + dropped;
  return { planned: statuses.length, done, notYet, dropped, open, rate: checked ? done / checked : null };
}
