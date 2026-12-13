import Link from "next/link";
import { getDb } from "@/lib/db/client";
import { computeDashboard, getRecentEvents, type Dashboard } from "@/lib/research/metrics";
import { LineChart } from "@/components/research/LineChart";
import { OutcomeBars } from "@/components/research/OutcomeBars";
import { DataTable } from "@/components/research/DataTable";
import { SERIES } from "@/components/research/palette";
import { POC_NOTICE } from "@/components/shell/PocNotice";

export const dynamic = "force-dynamic";
export const metadata = { title: "Research dashboard · Money Circle POC" };

const pct = (v: number | null | undefined, d = 0) => (v === null || v === undefined ? "–" : `${(v * 100).toFixed(d)}%`);
const num = (v: number | null | undefined, d = 2) => {
  if (v === null || v === undefined) return "–";
  const t = v.toFixed(d);
  return Number(t) === 0 ? (0).toFixed(d) : t.replace("-", "−"); // no "-0.00"
};
const pp = (v: number | null) => (v === null ? "–" : `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)} pts`);

function Headline({ h }: { h: Dashboard["headlines"][number] }) {
  const isMean = h.kind === "mean";
  const val = (c: typeof h.circle) => ("p" in c ? pct(c.p) : num(c.mean));
  const ci = (c: typeof h.circle) => ("p" in c ? `${pct(c.lo)}–${pct(c.hi)}` : `${num(c.lo)}–${num(c.hi)}`);
  const n = (c: typeof h.circle) => c.n;
  const d = h.diff;
  return (
    <div className="rounded-2xl bg-sand-200 p-4" data-testid={`headline-${h.key}`}>
      <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">{h.label}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(["circle", "solo"] as const).map((k) => (
          <div key={k}>
            <p className="flex items-center gap-1.5 text-[12px]"><span className="inline-block h-0.5 w-4" style={{ background: SERIES[k].color, borderTop: k === "solo" ? `2px dashed ${SERIES[k].color}` : undefined, height: k === "solo" ? 0 : 2 }} />{SERIES[k].label}</p>
            <p className="font-serif text-[28px] leading-tight tabular-nums">{val(h[k])}</p>
            <p className="text-[12px] leading-snug text-forest-700 tabular-nums">95% CI {ci(h[k])}<br />n = {n(h[k])}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 border-t border-line pt-2 text-[12px] tabular-nums">
        Difference: <strong>{isMean ? (d.diff === null ? "–" : `${d.diff >= 0 ? "+" : "−"}${Math.abs(d.diff).toFixed(2)}`) : pp(d.diff)}</strong>
        {d.lo !== null && <> (95% CI {isMean ? `${num(d.lo)} to ${num(d.hi)}` : `${pp(d.lo)} to ${pp(d.hi)}`})</>}
        {d.significant ? "" : " · not distinguishable from zero"}
      </p>
      <p className="mt-1 text-[12px] text-forest-700">{h.definition}</p>
    </div>
  );
}

function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-cream-100 p-5 ring-1 ring-line">
      <h2 className="font-serif text-[20px] font-bold">{title}</h2>
      {sub && <p className="mb-3 text-[13px] text-forest-700">{sub}</p>}
      {children}
    </section>
  );
}

export default async function ResearchPage() {
  const db = await getDb();
  const [d, recent] = await Promise.all([computeDashboard(db), getRecentEvents(db, 15)]);
  const seriesRows = (s: { week: number; circle: number | null; solo: number | null }[], f: (v: number | null) => string) => s.map((r) => [`W${r.week}`, f(r.circle), f(r.solo)]);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      <header className="space-y-2">
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">Research dashboard · long-run measurement</p>
        <h1 className="font-serif text-[34px] font-bold leading-tight">Does a circle change what happens over time?</h1>
        <p className="max-w-3xl text-[15px] text-forest-700">
          Circle users vs solo users across {d.weeks} weeks, computed only from the event log ({d.totalEvents.toLocaleString()} events,
          {" "}{d.cohorts.circle} circle · {d.cohorts.solo} solo). Each event carries its arm, so this reads like an A/B readout.
        </p>
        <p className="inline-block rounded-full bg-butter-100 px-3 py-1 text-[12px]" data-testid="synthetic-banner">
          Synthetic data with deliberately seeded effects. Illustrative of the measurement setup, not a finding.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {d.headlines.map((h) => <Headline key={h.key} h={h} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Retention" sub="Share of each cohort with any activity, by week">
          <LineChart title="Weekly retention, circle vs solo" data={d.retention.byWeek} yMin={0} yMax={1} format="pct" />
          <DataTable caption="Weekly retention" head={["Week", "Circle", "Solo"]} rows={seriesRows(d.retention.byWeek, (v) => pct(v, 1))} />
        </Panel>
        <Panel title="Ritual completion" sub="Share of each cohort completing the weekly ritual">
          <LineChart title="Weekly ritual completion, circle vs solo" data={d.ritual.byWeek} yMin={0} yMax={1} format="pct" />
          <DataTable caption="Weekly ritual completion" head={["Week", "Circle", "Solo"]} rows={seriesRows(d.ritual.byWeek, (v) => pct(v, 1))} />
        </Panel>
        <Panel title="Confidence pulse" sub="Mean answer to “How confident did you feel about money this week?” (1–5)">
          <LineChart title="Weekly confidence pulse, circle vs solo" data={d.pulse.byWeek} yMin={1} yMax={5} format="score" />
          <DataTable caption="Weekly confidence pulse" head={["Week", "Circle", "Solo"]} rows={seriesRows(d.pulse.byWeek, (v) => num(v))} />
        </Panel>
        <Panel title="Withdrawal pause outcomes" sub="What happened after the pause screen">
          <OutcomeBars rows={[{ label: "Circle", o: d.withdrawal.circle.outcomes }, { label: "Solo", o: d.withdrawal.solo.outcomes }]} />
          <DataTable caption="Withdrawal outcomes" head={["Arm", "Kept", "Took less", "Took full"]}
            rows={(["circle", "solo"] as const).map((k) => [SERIES[k].label, d.withdrawal[k].outcomes.kept, d.withdrawal[k].outcomes.withdrew_less, d.withdrawal[k].outcomes.withdrew_full])} />
          <p className="mt-4 text-[13px]">Cancel follow-through: circle {d.cancel.circle.x}/{d.cancel.circle.n} plans done, solo {d.cancel.solo.x}/{d.cancel.solo.n}.</p>
        </Panel>
      </div>

      <Panel title="How this is set up" sub="What a real 12-month version would change">
        <ul className="list-disc space-y-1 pl-5 text-[14px]">
          <li><strong>Arms:</strong> <code>users.cohort</code> (circle / solo), stamped on every event by <code>logEvent()</code>. Here it's seeded; in production it would come from randomised assignment at signup.</li>
          <li><strong>Unit:</strong> person-week. Week 1 starts at the first event in the log ({d.studyStart.toISOString().slice(0, 10)}).</li>
          <li><strong>Intervals:</strong> Wilson for each arm's proportion; Wald for differences; normal approximation for means. No correction for the five comparisons.</li>
          <li><strong>12-month version:</strong> pre-register the five outcomes, add the CFPB financial well-being scale at baseline/3/6/12 months, and cluster standard errors by circle (members of a circle aren't independent).</li>
        </ul>
      </Panel>

      <Panel title="Event log" sub="Most recent events, exactly as stored">
        <div className="overflow-x-auto">
          <table className="w-full text-[12px] tabular-nums" data-testid="event-log">
            <thead><tr className="text-left">{["id", "at (UTC)", "user", "arm", "event", "props"].map((h) => <th key={h} className="border-b border-line py-1 pr-3">{h}</th>)}</tr></thead>
            <tbody>
              {recent.map((e) => (
                <tr key={e.id} className="border-b border-line/60">
                  <td className="py-1 pr-3">{e.id}</td><td className="pr-3">{e.at.toISOString().slice(0, 16).replace("T", " ")}</td>
                  <td className="pr-3">{e.userId}</td><td className="pr-3">{e.cohort}</td><td className="pr-3 font-mono">{e.name}</td>
                  <td className="font-mono text-forest-700">{JSON.stringify(e.props)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <footer className="flex justify-between text-[12px] text-forest-700">
        <Link href="/" className="underline">← Back to the app</Link>
        <span>{POC_NOTICE}</span>
      </footer>
    </main>
  );
}
