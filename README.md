# Money Circle

> **Unofficial proof of concept, built on synthetic data. Not affiliated with Mary & Pip.**
> No real money, bank connections or accounts are involved.

## Problem and what I built

Mary & Pip's research report lists ten app features and names four next steps and caveats: peer-to-peer conversation as the next thing to build and test; a cancel list being a step short of cancelling; some savings gains fading as people withdraw; and measuring confidence and well-being over 12 months. This is a mobile-first Next.js app that:

- **Part A:** rebuilds their ten features at demo level (ritual, goals, auto-save, journey, subscriptions, why-explainers, gratitude, score, Learn + Ask).
- **Part B:** builds on those four next steps:
  - **Money Circle:** a private group of 3–5.
  - **Cancel plans:** "by when", then "Did it happen?" at the next ritual.
  - **Withdrawal pause:** three equal-weight choices, and it never blocks.
  - **Research dashboard + weekly confidence pulse:** circle vs solo results, with 95% confidence intervals.
- **Part C:** a case study at [`/review`](app/review/page.tsx).

Demo mode: 5 people in one circle, 8 weeks of history, plus 500 simulated people per arm for the dashboard.

> **Reading the dashboard:** the circle and solo arms are simulated, with effect sizes set in the seed, so the dashboard shows what the analysis would report, not evidence. In real use people choose whether to join a circle, so a circle-vs-solo gap would be a correlation, not a cause, until it's tested with random assignment (for example, randomised circle invitations).

![Home](docs-public/home.png) ![Ritual](docs-public/ritual.png) ![Circle](docs-public/circle.png)

## Architecture

```mermaid
flowchart LR
  B[Browser · 390px phone frame] -->|RSC pages + server actions| N[Next.js 16 on Vercel]
  N --> S[lib/* services<br/>goals · ritual · circle · subscriptions · score]
  S --> DB[(Postgres + pgvector<br/>Supabase · PGlite locally)]
  S --> E[logEvent → events<br/>stamped with cohort]
  E --> R[/research dashboard/]
  N --> A[Ask: retrieve → gate → LLM → cite check]
  A -->|question + lesson excerpts only| L[LLM provider<br/>Cloudflare · Anthropic · OpenAI · mock]
  A --> DB
```

## Data model (key tables)

| Area | Tables |
|---|---|
| People | `users` (cohort: circle / solo, `is_demo`) |
| Saving | `goals`, `auto_transfers`, `transactions`, `withdrawal_attempts` (outcome: kept / less / full) |
| Ritual | `rituals`, `weekly_actions`, `gratitude_entries`, `journey_steps` |
| Subscriptions | `subscriptions`, `cancel_plans` (planned → done / not_yet / dropped; at most one open plan per subscription) |
| Circle | `circles`, `circle_members`, `circle_posts`, `reactions`, `nudges`, `mutes`, `reports` |
| Learn | `lessons`, `lesson_steps`, `lesson_chunks` (embedding + embedder name), `lesson_progress` |
| Research | `events` (name, props, cohort, time): the dashboard is built from this table alone |

```mermaid
erDiagram
  USERS ||--o{ GOALS : owns
  GOALS ||--o| AUTO_TRANSFERS : "one per goal"
  GOALS ||--o{ TRANSACTIONS : has
  GOALS ||--o{ WITHDRAWAL_ATTEMPTS : has
  USERS ||--o{ SUBSCRIPTIONS : has
  SUBSCRIPTIONS ||--o{ CANCEL_PLANS : "at most one open"
  USERS ||--o{ RITUALS : "one per week"
  RITUALS ||--o{ GRATITUDE_ENTRIES : ends_with
  CIRCLES ||--o{ CIRCLE_MEMBERS : has
  USERS ||--o{ CIRCLE_MEMBERS : joins
  CIRCLES ||--o{ CIRCLE_POSTS : has
  CIRCLE_POSTS ||--o{ REACTIONS : gets
  CIRCLE_POSTS ||--o{ REPORTS : gets
  CIRCLES ||--o{ NUDGES : "one per pair per week"
  LESSONS ||--o{ LESSON_STEPS : has
  LESSON_STEPS ||--o{ LESSON_CHUNKS : "embedded for Ask"
  USERS ||--o{ EVENTS : "every action, cohort-stamped"
```

Schema: [lib/db/schema.ts](lib/db/schema.ts). Constraints live in the database, not just the code: one open cancel plan per subscription (partial unique index), one ritual per week, one nudge per pair per week, one report per person per post, checks on amounts and steps, cascades from posts, goals and subscriptions.

## Routes and server actions

There are no REST API routes. All writes are server actions, and each one checks the current demo user on the server.

- **Pages:** `/`, `/ritual`, `/goals`, `/goals/new`, `/goals/[id]/withdraw`, `/subscriptions`, `/circle`, `/journey`, `/gratitude`, `/score`, `/learn`, `/learn/[slug]`, `/learn/ask`, `/research`, `/review`.
- **Server actions:**

| File | Actions |
|---|---|
| [app/actions.ts](app/actions.ts) | `switchUser` |
| [ritual/actions.ts](app/(app)/ritual/actions.ts) | `stepAction`, `pulseAction`, `pickAction`, `lastDoneAction`, `finishAction` |
| [goals/actions.ts](app/(app)/goals/actions.ts) | `createGoalAction`, `setAutoTransferAction`, `startWithdrawalAction`, `completeWithdrawalAction` |
| [subscriptions/actions.ts](app/(app)/subscriptions/actions.ts) | `planCancelAction`, `checkPlanAction` |
| [circle/actions.ts](app/(app)/circle/actions.ts) | `postAction`, `reactAction`, `nudgeAction`, `muteAction`, `reportAction`, `leaveAction`, `rejoinAction` |
| [learn/actions.ts](app/(app)/learn/actions.ts) | `askOne`, `trackLesson` |

## Security and privacy

- **No real data:** every person, balance and post is synthetic and seeded. There is no auth, and no bank or payment connection. The demo user is a cookie.
- **Nothing about the user goes to an AI:** Ask sends the model only the question and the matching lesson excerpts. No name, id, balance or history is sent. Questions are not stored; the event log records only the outcome and the number of citations.
- **Amount detection:** before a Circle post goes out, [lib/circle/amounts.ts](lib/circle/amounts.ts) flags amounts like "$40", "£1,200", "€1.000,50", "¥3000", "₹500", "C$40", "CHF 200", "$1.2m", "5k", "-$50", "$20–30", "40$", "200 bucks", "40 quid", "two grand", "fifty dollars", and the words "salary", "paycheck", "income", "net worth", "my raise", "bonus", "rent", "debt", "loan", "owe", "mortgage", "credit card balance". It warns and asks her to confirm; it never blocks. The server re-runs it on every post and stores only the kinds it found. Race distances ("5k run") aren't flagged; "rent a bike" is (a warning costs one tap).
- **Private circle:** posts are visible only to members, and the screen says so. Mute, report and leave are always one tap away.
- **Secrets:**
  - Keys live only in `.env.local` and Vercel env vars, and `.env*` is gitignored except `.env.example`.
  - No key reaches the browser: all provider calls run on the server.
  - The error screen never shows raw error text.

## Failure handling

- **Seed guard:** `db:seed` refuses to wipe a hosted database unless you set `SEED_CONFIRM=yes`.
- **Embedder-mismatch check:** retrieval only uses chunks embedded by the running embedder. If there are none, it fails loudly with "reseed with the same EMBED_PROVIDER", instead of returning wrong matches.
- **Daily cap:** Ask allows 20 questions per browser per day (`ASK_DAILY_LIMIT`). After that, a friendly system message appears; refused questions don't count.
- **Circle caps:** 10 posts and 5 nudges per person per day (`POST_DAILY_LIMIT`, `NUDGE_DAILY_LIMIT`), counted from the event log. Over the cap she sees a calm message and keeps her draft; refused attempts don't count.
- **Retrieval gate:**
  - Each embedder has its own measured cutoff (local 0.23, Cloudflare 0.53). Below it, Ask says "not in the lessons" without calling the model.
  - The model may also reply `NOT_IN_LESSONS`.
  - Citations to sources that weren't retrieved are stripped.
- **Loading and errors:**
  - Every screen shows a skeleton while loading, and a calm "Try again" screen if it fails.
  - In Ask, a failed request says so and offers a retry.
  - In Circle, a failed post keeps the draft, and a failed cheer is explained and left unchanged.
- **Data rules:**
  - One open cancel plan per subscription.
  - "Keeping it" is final.
  - "Followed through" counts only subscriptions that are really cancelled.

## What's left for production

- Real auth (passkeys / email) and row-level security in Supabase. The demo cookie only picks which synthetic person you are; it is not authentication. Server actions already validate input (Zod) and check membership and ownership on the server.
- Bank data via an aggregator. Subscription detection would then come from real transactions instead of the seed.
- Server-side moderation of Circle reports, plus a rate limit on posting and nudges.
- An Ask cap per account, not per cookie. Evaluation sets for the retrieval cutoff on each embedder.
- Pre-registration for the circle vs solo study, IRB / consent text, and a retention policy for `events`.
- Observability: error tracking with the digests, plus uptime checks.

## Run it

Requires Node 20.12+.

```bash
npm install
npm run db:seed        # local Postgres (PGlite in .pglite/), seeded
npm run dev            # http://localhost:3000. Switch person with the avatars at the top.
```

No keys are needed: Ask falls back to a mock model and a local embedder. To use a real model, copy `.env.example` to `.env.local` and set **one** of the following, then reseed so the lesson index matches:

- `CF_ACCOUNT_ID` + `CF_API_TOKEN` (default when present)
- `ANTHROPIC_API_KEY` with `LLM_PROVIDER=anthropic`
- `OPENAI_API_KEY` with `LLM_PROVIDER=openai`

Hosted Postgres: set `DATABASE_URL`. Use the pooler (port 6543) for the app and the direct connection (port 5432) for scripts:

```bash
DATABASE_URL="<direct>" npm run db:migrate
DATABASE_URL="<direct>" SEED_CONFIRM=yes npm run db:seed   # wipes and reseeds; 8 weeks back from today
```

## Tests

| Suite | Count | Command |
|---|---|---|
| Unit (Vitest, offline, mock provider) | 348 | `npm test` |
| E2E (Playwright: desktop + 390px mobile, isolated seeded DB) | 32 | `npm run test:e2e` |

`npm run counts` refreshes those counts; `/review` shows them live.

## Live demo

https://money-circle-seven.vercel.app

## Credits and licence

Photos from Unsplash, used under the Unsplash License.

Design reference: Mary & Pip's research report, used under **CC BY 4.0**. All microcopy, lessons and data here are original and synthetic. Mary & Pip did not make, review or endorse this project.
