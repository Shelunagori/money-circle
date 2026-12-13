/** The Money Ritual: five steps, each with its reason ("Explain the why"), ending on gratitude (peak-end). */
export const RITUAL_STEPS = [
  { key: "look", line: "Looking without fixing makes it easier to look at all.", title: "Everything in one place.", sub: "Just looking. Nothing to do here.",
    why: "Looking without having to fix anything makes it easier to look at all. Regular, low-stakes looks keep small things small." },
  { key: "check-in", line: "Closing the loop is how a plan becomes a habit.", title: "How did last week go?", sub: "A quick check on what you planned.",
    why: "Closing the loop on a plan is how a plan turns into a habit. 'Not yet' is a perfectly good answer." },
  { key: "pulse", line: "How you feel shows progress balances can't.", title: "How confident did you feel about money this week?", sub: "One tap. There's no wrong answer.",
    why: "Noticing how you feel over the weeks shows progress that balances alone don't." },
  { key: "small-thing", line: "One finished action beats a big unfinished plan.", title: "Pick one small thing.", sub: "Just one. Less clutter, less stress.",
    why: "One small action you finish builds more confidence than a big plan you don't. Small wins add up." },
  { key: "gratitude", line: "We remember endings, so this one ends well.", title: "What's a money moment that made you smile?", sub: "Even something tiny counts.",
    why: "We remember how things end, so the ritual ends on something good. You'll be able to look back on these." },
] as const;

export type RitualStepKey = (typeof RITUAL_STEPS)[number]["key"];

export const SMALL_THINGS = [
  { text: "Review my subscriptions", sub: "Check for ones you've forgotten about", href: "/subscriptions" },
  { text: "Start a savings goal", sub: "A trip? A new laptop? Just because?", href: "/goals/new" },
  { text: "Turn on a small auto-save", sub: "Even $25 a week runs on its own", href: "/goals" },
  { text: "Read one short lesson", sub: "Five minutes, at your pace", href: "/learn" },
] as const;
