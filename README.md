# Money Circle

> **Unofficial proof of concept, built on synthetic data. Not affiliated with Mary & Pip.**
> No real money, bank connections or accounts are involved.

## What it is

Mary & Pip's research report sets out behavioural design principles, ten app features, and a few open problems they haven't solved yet. This project is a working, mobile-first web app built from that report:

- **Part A** rebuilds their ten features at demo level.
- **Part B** goes deeper on four open problems: peer-to-peer conversation, cancel follow-through, withdrawals that fade savings gains, and long-run measurement.
- **Part C** is an engineering case study at [`/review`](app/review/page.tsx).

A demo mode lets you switch between five people who share one circle. The seed covers about 8 weeks of history, plus 500 simulated people per arm for the research dashboard.

## How it maps to the report

### Part A: their ten features

| # | Feature | Where | What it does here |
|---|---|---|---|
| 1 | Pick one small thing | `/ritual`, step 4 | One action a week, asked about in next week's check-in |
| 2 | Make saving automatic | `/goals` | Preset recurring transfer per goal (mock) |
| 3 | Savings goals | `/goals/new` | Name, target, progress bar, its own pot |
| 4 | Your money journey | `/journey` | Four steps, ticked off from your data |
| 5 | Subscription review | `/subscriptions` | Everything on one screen, with "not used lately" hints |
| 6 | Explain the why | `/ritual` | A one-line why on every step, plus "Read more" |
| 7 | Gratitude journal | `/gratitude` | The ritual ends on a saved money moment |
| 8 | Money Ritual | `/ritual` | Five steps, about ten minutes, once a week |
| 9 | Financial Health Score | `/score` | One number from four parts, each with a next step |
| 10 | Learn library | `/learn` | Step-by-step animated lessons, plus Ask: answers only from the lessons, with citations |

### Part B: their open problems

| Report principle and open problem (paraphrased) | What's built | How it's measured |
|---|---|---|
| **P3, normalising money talk:** Learn talks one way today; peer-to-peer is what they want to build and test next | **Money Circle** (`/circle`): private group of 3–5, shared small things/wins/reflections, cheers, a group weekly streak, gentle nudges, amount warning before posting, mute/report/leave | Circle vs solo on ritual completion, week-8 activity and a weekly confidence pulse |
| **P4, confidence:** a cancel list stops a step short of cancelling; they track follow-through | **Cancel plans** (`/subscriptions`): which one, by when; the next ritual asks "Did it happen?" | Plans checked vs done |
| **P1, tiny changes:** part of the savings gain fades as people withdraw | **Withdrawal pause** (`/goals/…/withdraw`): goal and progress shown, three equal-weight choices, never blocks | Keep / withdraw less / withdraw all |
| **P5, metrics that matter:** weekly engagement now; confidence, community and financial well-being over 12 months | **Event log + research dashboard** (`/research`) and a **weekly confidence pulse** in the ritual: every action stamped with cohort, 95% confidence intervals | The dashboard itself |

### Part C

[`/review`](app/review/page.tsx) covers, for each open problem, the report's point, the problem, what was built and how it's measured. It also includes the architecture, data model, RAG flow, guardrails, known limitations, live test counts and design decisions.

## Run it locally

Requirements: Node 20.12+ (for `process.loadEnvFile`).

```bash
npm install
npm run db:seed        # creates a local Postgres (PGlite, in .pglite/) and seeds it
npm run dev            # http://localhost:3000
```

No external database or API keys are needed. Without keys, Ask uses a built-in extractive mock and a local embedder.

To use a real model, copy `.env.example` to `.env.local` and set **one** of these:

- `CF_ACCOUNT_ID` + `CF_API_TOKEN`: Cloudflare Workers AI (Llama 3.3 70B + bge-m3); this is the default when present
- `ANTHROPIC_API_KEY` with `LLM_PROVIDER=anthropic`
- `OPENAI_API_KEY` with `LLM_PROVIDER=openai`

Then run `npm run db:seed` again so the lesson index is rebuilt with the matching embedder.

### Hosted Postgres (Supabase)

Setting `DATABASE_URL` switches the app from PGlite to that database. Use the transaction pooler string (port 6543) for the running app, and the direct connection (port 5432) for one-off scripts:

```bash
DATABASE_URL="<direct string>" npm run db:migrate                    # applies db/migrations (enables pgvector)
DATABASE_URL="<direct string>" SEED_CONFIRM=yes npm run db:seed      # wipes and reseeds; refuses without SEED_CONFIRM
```

The seed builds 8 weeks of history back from today, so re-seed now and then to keep the demo current. It also indexes the lessons with whichever embedder is configured, which must match production (Cloudflare when `CF_*` is set). Tests set `FORCE_PGLITE=1` and never touch `DATABASE_URL`.

Tests:

```bash
npm test               # Vitest unit tests (offline, mock provider)
npm run test:e2e       # Playwright: desktop + one 390px mobile run, isolated seeded database
npm run counts         # refresh the test counts shown on /review
```

Useful pages: `/` (app, use the avatars at the top to switch person), `/research`, `/review`.

## Live demo

_Link added at deploy (Phase 8)._

## Credits and licence

Photos from Unsplash, used under the Unsplash License.

Design reference: Mary & Pip's research report, used under **CC BY 4.0**. Colours and type are matched to the report; all microcopy, lessons and data in this project are original and synthetic. Mary & Pip did not make, review or endorse this project.
