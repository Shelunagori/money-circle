export const STARTER_CUSHION_CENTS = 100_000;

export function deriveJourney(i: { accountsConnected: boolean; emergencyCents: number; autoSaving: boolean; ritualsCompleted: number }) {
  const steps = [
    { title: "Connect your accounts", sub: "Your whole picture, in one place.", done: i.accountsConnected, href: "/" },
    { title: "Start a starter cushion", sub: "A first $1,000 for life's small surprises.", done: i.emergencyCents >= STARTER_CUSHION_CENTS, href: "/goals" },
    { title: "Make saving automatic", sub: "One decision, then it runs on its own.", done: i.autoSaving, href: "/goals" },
    { title: "Your first Money Ritual", sub: "Ten calm minutes, once a week.", done: i.ritualsCompleted > 0, href: "/ritual" },
  ];
  const idx = steps.findIndex((s) => !s.done);
  return { steps, current: idx === -1 ? null : idx + 1 };
}
