export type WithdrawOutcome = "withdrew_full" | "withdrew_less" | "kept";

/** What the pause screen shows: which goal, how close she is, what this withdrawal means in weeks of saving. */
export function pauseInfo(goal: { name: string; targetCents: number; balanceCents: number; weeklyAutoCents: number }, amountCents: number) {
  const amount = Math.min(Math.max(0, amountCents), goal.balanceCents);
  const pct = (c: number) => (goal.targetCents > 0 ? Math.round((c / goal.targetCents) * 100) : 0);
  const left = goal.balanceCents - amount;
  return {
    goalName: goal.name,
    pctNow: pct(goal.balanceCents),
    pctAfter: pct(left),
    weeksOfSaving: goal.weeklyAutoCents > 0 ? Math.ceil(amount / goal.weeklyAutoCents) : null,
    leftAfterCents: left,
  };
}

export function classifyWithdrawal(requestedCents: number, finalCents: number): WithdrawOutcome {
  if (finalCents <= 0) return "kept";
  return finalCents >= requestedCents ? "withdrew_full" : "withdrew_less";
}
