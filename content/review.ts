/** Content for the /review engineering case study. Report wording is paraphrased, not quoted. */

export const FEATURES = [
  { n: 1, name: "Pick one small thing", route: "/ritual", how: "Step 4 of the ritual: one action from a short list, stored per week and asked about in next week's check-in." },
  { n: 2, name: "Make saving automatic", route: "/goals", how: "Preset recurring transfer per goal ($25 to $250, weekly to monthly). Mock only: no money moves." },
  { n: 3, name: "Savings goals", route: "/goals/new", how: "Name + target, a progress bar and its own pot." },
  { n: 4, name: "Your money journey", route: "/journey", how: "Four steps ticked off from the user's own data, current step highlighted." },
  { n: 5, name: "Subscription review", route: "/subscriptions", how: "All subscriptions on one screen with monthly total and ‘not used lately’ hints." },
  { n: 6, name: "Explain the why", route: "/ritual", how: "A one-line why on every ritual step, always visible, with ‘Read more’ for detail." },
  { n: 7, name: "Gratitude journal", route: "/gratitude", how: "The ritual ends on a saved money moment; the journal lists them." },
  { n: 8, name: "Money Ritual", route: "/ritual", how: "Five steps, about ten minutes, once per ISO week, resumable, ending on gratitude." },
  { n: 9, name: "Financial Health Score", route: "/score", how: "One number from four equal parts (runway, automatic saving, subscriptions, ritual), each with one next step." },
  { n: 10, name: "Learn library", route: "/learn", how: "Five step-by-step lessons with animated diagrams, plus Ask: answers only from the lessons, with step citations." },
] as const;

export const PROBLEMS = [
  {
    key: "peer", title: "Peer-to-peer conversation", route: "/circle",
    source: "Principle 3, normalising money talk. Under \u2018Next\u2019, the report notes that Learn only talks one way today, and that peer-to-peer conversation is what they plan to build and test next.",
    problem: "Content alone doesn't create the social accountability that keeps a weekly habit going, and money talk among peers carries privacy and comparison risk.",
    built: "Money Circle: a private group of 3–5. Share a small thing, a win or a lesson reflection; cheers instead of comments; a group (not individual) weekly streak; gentle nudges capped at 2 per person per week; amount detection that warns before posting (never blocks); mute, report (hidden after 2), leave and rejoin.",
    measured: "Every action is an event stamped with cohort. The dashboard compares circle vs solo on ritual completion, week-8 activity and the weekly confidence pulse, with 95% CIs.",
  },
  {
    key: "cancel", title: "Cancel follow-through", route: "/subscriptions",
    source: "Principle 4, confidence. Its caveat: listing what to cancel stops one step before the cancelling itself, and they track whether people follow through.",
    problem: "Intentions made during review often don't turn into the cancellation itself.",
    built: "From the review she makes a cancel plan (which one, by when, 1–30 days). The next ritual asks ‘Did it happen?’ with three neutral answers: done, not yet (+7 days) or keeping it.",
    measured: "Plans checked vs plans done, per person on the subscriptions screen and per cohort on the dashboard (cancel follow-through).",
  },
  {
    key: "withdraw", title: "Withdrawals fade the gains", route: "/goals",
    source: "Principle 1, tiny changes. Its caveat: part of the savings gain fades as people take money back out.",
    problem: "Automatic saving builds balances, but impulsive withdrawals can undo them, and blocking would break trust.",
    built: "A short pause before withdrawing from a pot: what the goal was for and how close she is. Three equal-weight choices (withdraw all, withdraw less, keep it), with no highlighted default. It never blocks.",
    measured: "Each pause is classified keep / less / all and logged. The dashboard shows ‘kept some or all’ by cohort.",
  },
  {
    key: "measure", title: "Long-run measurement", route: "/research",
    source: "Principle 5, metrics that matter. Weekly engagement is what they measure now; over 12 months they want to track confidence, community and financial well-being.",
    problem: "Engagement counts don't say whether people feel more confident, and a feature launch without a comparison group can't show cause.",
    built: "An append-only event log with cohort on every row (an A/B-style setup), a weekly 1–5 confidence pulse inside the ritual, and a research dashboard over 500 simulated people per arm across 8 weeks.",
    measured: "Wilson intervals for proportions and Welch-style intervals for means. Seeded effects are deliberately modest (3–8 pts), and several aren't distinguishable from zero, which is the honest default at this sample size.",
  },
] as const;

export const GUARDRAILS = [
  { title: "No amounts in the circle by default", detail: "Posts are scanned for dollar figures and money words (salary, rent, debt). She sees a butter-toned ‘just checking’ note and decides; nothing is blocked." },
  { title: "Educational, not advice", detail: "Questions asking what she personally should do are detected before retrieval and answered with a kind redirect. Every answer carries an ‘educational, not advice’ note." },
  { title: "Answers only from the lessons", detail: "A retrieval score gate per embedder, a NOT_IN_LESSONS sentinel from the model, and citation parsing that drops any source not actually retrieved." },
  { title: "Neutral choices", detail: "Pause, cancel check-in and nudges use equal-weight options and no shaming copy; ‘not yet’ and ‘keeping it’ are first-class answers." },
  { title: "Nudge limits", detail: "At most 2 gentle nudges per person per week; muted members are skipped." },
  { title: "Spend caps", detail: "Ask is limited to 20 questions per browser per day, and limited replies aren't counted." },
] as const;

export const DECISIONS = [
  { title: "One event log, cohort on every row", why: "Any future metric can be computed from history without new instrumentation, and circle vs solo reads like an experiment." },
  { title: "Swappable providers", why: "Cloudflare Workers AI by default (Llama 3.3 70B + bge-m3), Anthropic, OpenAI or Voyage via env; a deterministic mock and local embedder keep tests offline and free." },
  { title: "Embedder recorded per chunk", why: "Retrieval refuses to compare vectors from different embedders, and each embedder has its own calibrated cutoff." },
  { title: "Postgres everywhere", why: "PGlite in-process for local dev and tests, Supabase Postgres in production, same SQL and migrations via Drizzle." },
  { title: "Demo personas excluded from research", why: "The five switchable users are scripted, so the dashboard only counts the simulated population." },
  { title: "Synthetic constants are labelled", why: "Monthly essentials ($2,500) and the score weighting are illustrative and the UI says so." },
] as const;

export const DATA_MODEL = [
  { group: "People", tables: "users (cohort, isDemo), circles, circle_members, mutes" },
  { group: "Money", tables: "goals, auto_transfers, transactions, withdrawal_attempts, subscriptions, cancel_plans" },
  { group: "Ritual", tables: "rituals, weekly_actions, gratitude_entries, journey_steps (reserved)" },
  { group: "Circle", tables: "circle_posts, reactions, reports, nudges" },
  { group: "Learn", tables: "lessons, lesson_steps, lesson_chunks (pgvector + embedder), lesson_progress" },
  { group: "Research", tables: "events (user, name, props, cohort, at)" },
] as const;

export const RAG_FLOW = [
  "Question arrives; the advice detector redirects personal ‘what should I do’ questions before any retrieval.",
  "Embed the question with the same embedder that built the index.",
  "Cosine search over lesson-step chunks in pgvector; below the per-embedder cutoff means ‘not in the lessons’.",
  "The model answers only from the numbered sources, citing [S#], or replies NOT_IN_LESSONS.",
  "Citations are parsed and checked against what was retrieved; each links to the lesson step.",
] as const;
