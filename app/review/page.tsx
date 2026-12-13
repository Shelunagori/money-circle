import Link from "next/link";
import { FEATURES, PROBLEMS, GUARDRAILS, DECISIONS, DATA_MODEL, RAG_FLOW } from "@/content/review";
import { KNOWN_LIMITATIONS } from "@/content/limitations";
import counts from "@/content/test-counts.json";

export const metadata = { title: "Engineering review · Money Circle POC" };
const REPO = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/Shelunagori/money-circle";

function Section({ title, eyebrow, children, id }: { title: string; eyebrow: string; children: React.ReactNode; id?: string }) {
  return (
    <section className="space-y-4" data-testid={id}>
      <div>
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">{eyebrow}</p>
        <h2 className="font-serif text-[26px] font-bold leading-tight">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Box({ x, y, w, h, title, sub, dark }: { x: number; y: number; w: number; h: number; title: string; sub: string; dark?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={14} fill={dark ? "#24382a" : "#ece0c8"} />
      <text x={x + 14} y={y + 26} fontFamily="var(--font-serif)" fontSize={15} fontWeight={600} fill={dark ? "#faf6ea" : "#182617"}>{title}</text>
      <text x={x + 14} y={y + 46} fontSize={12} fill={dark ? "#9fb09a" : "#3f503d"}>{sub}</text>
    </g>
  );
}
const Arrow = ({ d }: { d: string }) => <path d={d} stroke="#3f503d" strokeWidth={1.5} fill="none" markerEnd="url(#ah)" />;

function Architecture() {
  return (
    <svg viewBox="0 0 900 330" role="img" aria-label="Architecture diagram: phone-frame UI and server actions over one Postgres with an event log, an LLM provider for Ask, and the research dashboard reading the events" className="w-full">
      <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3f503d" /></marker></defs>
      <Box x={10} y={20} w={250} h={64} title="Phone-frame app" sub="Next.js App Router · React 19" dark />
      <Box x={10} y={130} w={250} h={64} title="Server actions" sub="ritual · circle · goals · subs · learn" />
      <Box x={330} y={130} w={240} h={64} title="logEvent()" sub="every action, stamped with cohort" />
      <Box x={640} y={130} w={250} h={64} title="Postgres + pgvector" sub="PGlite locally · Supabase in prod" dark />
      <Box x={330} y={250} w={240} h={64} title="RAG: retrieve → answer" sub="score gate · citations · advice check" />
      <Box x={640} y={250} w={250} h={64} title="LLM provider (env)" sub="Cloudflare · Anthropic · OpenAI · mock" />
      <Box x={640} y={20} w={250} h={64} title="/research dashboard" sub="circle vs solo · 95% CIs" />
      <Arrow d="M135 84 V126" />
      <Arrow d="M260 162 H326" />
      <Arrow d="M570 162 H636" />
      <Arrow d="M135 194 V282 H326" />
      <Arrow d="M570 282 H636" />
      <Arrow d="M450 250 V230 H765 V198" />
      <Arrow d="M765 130 V88" />
    </svg>
  );
}

export default function ReviewPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-12 px-6 py-10 text-ink-900">
      <header className="space-y-4">
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">Engineering case study</p>
        <h1 className="font-serif text-[40px] font-bold leading-[1.1]">Money Circle: from a behavioural report to a working proof of concept.</h1>
        <p className="max-w-2xl text-[16px] text-forest-700">
          Mary &amp; Pip's research report sets out principles, ten features, and the next steps and caveats it names itself. This POC rebuilds the features at demo level and goes deeper on four of those next steps, each measured from one event log.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="rounded-full bg-forest-800 px-5 py-3 font-serif text-[15px] font-semibold text-cream-50">Open the live demo</Link>
          <a href={REPO} className="rounded-full border border-forest-700 px-5 py-3 font-serif text-[15px] font-semibold">Code on GitHub</a>
          <Link href="/research" className="rounded-full border border-forest-700 px-5 py-3 font-serif text-[15px] font-semibold">Research dashboard</Link>
        </div>
      </header>

      <Section eyebrow="Part B · the main point" title="Their next steps, one by one.">
        <div className="space-y-4">
          {PROBLEMS.map((p, i) => (
            <article key={p.key} data-testid={`problem-${p.key}`} className="rounded-2xl bg-sand-200 p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-serif text-[22px] font-semibold">{i + 1}. {p.title}</h3>
                <Link href={p.route} className="shrink-0 text-[13px] underline">See it</Link>
              </div>
              <dl className="mt-3 grid gap-3 text-[14px] sm:grid-cols-[150px_1fr]">
                <dt className="font-semibold">From the report</dt><dd>{p.source}</dd>
                <dt className="font-semibold">What we noticed</dt><dd>{p.problem}</dd>
                <dt className="font-semibold">What I built</dt><dd>{p.built}</dd>
                <dt className="font-semibold">How it's measured</dt><dd>{p.measured}</dd>
              </dl>
            </article>
          ))}
        </div>
      </Section>

      <Section eyebrow="Part A" title="Their ten features, at demo level.">
        <ol className="grid gap-2 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.n} className="rounded-2xl bg-cream-100 p-4 text-[14px]">
              <Link href={f.route} className="font-serif text-[17px] font-semibold underline-offset-2 hover:underline">{f.n}. {f.name}</Link>
              <p className="mt-1 text-forest-700">{f.how}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section eyebrow="Architecture" title="One app, one database, one event log.">
        <div className="rounded-2xl bg-cream-100 p-4"><Architecture /></div>
      </Section>

      <div className="grid gap-12 md:grid-cols-2">
        <Section eyebrow="Data model" title="24 tables in six groups.">
          <dl className="space-y-2 text-[14px]">
            {DATA_MODEL.map((d) => <div key={d.group}><dt className="font-semibold">{d.group}</dt><dd className="font-mono text-[12px] text-forest-700">{d.tables}</dd></div>)}
          </dl>
        </Section>
        <Section eyebrow="Learn" title="How Ask stays grounded.">
          <ol className="list-decimal space-y-2 pl-5 text-[14px]">{RAG_FLOW.map((s) => <li key={s}>{s}</li>)}</ol>
        </Section>
      </div>

      <Section eyebrow="Safety" title="Guardrails.">
        <ul className="grid gap-3 sm:grid-cols-2">
          {GUARDRAILS.map((g) => <li key={g.title} className="rounded-2xl bg-sand-200 p-4 text-[14px]"><p className="font-semibold">{g.title}</p><p className="mt-1 text-forest-700">{g.detail}</p></li>)}
        </ul>
      </Section>

      <Section eyebrow="Honesty" title="Known limitations." id="limitations">
        <ul className="space-y-3">
          {KNOWN_LIMITATIONS.map((l) => (
            <li key={l.title} className="rounded-2xl border border-line p-4 text-[14px]">
              <p className="text-[12px] uppercase tracking-[0.14em] text-forest-700">{l.area}</p>
              <p className="font-semibold">{l.title}</p>
              <p className="mt-1 text-forest-700">{l.detail}</p>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-12 md:grid-cols-2">
        <Section eyebrow="Tests" title="What's checked." id="test-counts">
          <p className="text-[15px]">
            <strong className="font-serif text-[28px]">{counts.unit}</strong> unit tests in {counts.unitFiles} files (Vitest) and{" "}
            <strong className="font-serif text-[28px]">{counts.e2e}</strong> end-to-end tests in {counts.e2eFiles} files (Playwright, isolated database).
          </p>
          <p className="text-[13px] text-forest-700">Counted by the test runners themselves (`npm run counts`); a unit test fails if the file list changes without a recount. Tests use a deterministic mock model and a local embedder: offline and free.</p>
        </Section>
        <Section eyebrow="Decisions" title="Design choices, and why.">
          <ul className="space-y-2 text-[14px]">{DECISIONS.map((d) => <li key={d.title}><span className="font-semibold">{d.title}.</span> <span className="text-forest-700">{d.why}</span></li>)}</ul>
        </Section>
      </div>

      <footer className="border-t border-line pt-6 text-[13px] text-forest-700">
        <p data-testid="concept-note">An unofficial concept built on synthetic data. Not affiliated with Mary &amp; Pip.</p>
        <p className="mt-1">Design reference: Mary &amp; Pip's research report (CC BY 4.0). All microcopy here is original.</p>
      </footer>
    </main>
  );
}
