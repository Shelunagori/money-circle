"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { RITUAL_STEPS, SMALL_THINGS } from "@/lib/ritual/steps";
import { stepAction, pulseAction, pickAction, lastDoneAction, finishAction } from "@/app/(app)/ritual/actions";
import { DuePlansCheck } from "@/components/subscriptions/DuePlansCheck";
import { formatCents } from "@/lib/money";
import { Button, Card, Eyebrow, Heading, ProgressBar } from "@/components/ui";

type Props = {
  ritualId: number; completed: boolean; startAt: number;
  look: { savedCents: number; goals: number; subsMonthlyCents: number; subs: number };
  due: { id: number; subscriptionName: string; monthlyCents: number; dueBy: string }[];
  last: { id: number; text: string; done: boolean } | null; picked: string | null;
};

const PULSE = ["Not at all", "A little", "Somewhat", "Fairly", "Very"];

export function RitualFlow(p: Props) {
  const [i, setI] = useState(p.completed ? 5 : p.startAt);
  const [pulse, setPulse] = useState<number | null>(null);
  const [pick, setPick] = useState(p.picked);
  const [lastDone, setLastDone] = useState(p.last?.done ?? false);
  const [grat, setGrat] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  if (i >= 5) return (
    <div className="space-y-5" data-testid="ritual-done">
      <div>
        <Eyebrow>Money Ritual</Eyebrow>
        <Heading>That's your ritual for this week.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">Ten calm minutes, done. See you next week.</p>
      </div>
      <div className="grid gap-3">
        <Link href="/circle?share=ritual"><Button variant="dark" className="w-full">Tell your circle</Button></Link>
        <Link href="/gratitude"><Button variant="ghost" className="w-full">See your gratitude journal</Button></Link>
      </div>
    </div>
  );

  const step = RITUAL_STEPS[i];
  const next = (before?: () => Promise<void>) => start(async () => {
    setErr("");
    try { if (before) await before(); await stepAction(p.ritualId, i + 1); setI(i + 1); }
    catch { setErr("That didn't save. Mind trying again?"); }
  });

  return (
    <div className="space-y-5" data-testid={`ritual-step-${step.key}`}>
      <div>
        <Eyebrow>Money Ritual · Step {i + 1} of 5</Eyebrow>
        <div className="mt-2"><ProgressBar value={i + 1} max={5} label="Ritual progress" /></div>
        <Heading className="mt-3">{step.title}</Heading>
        <p className="mt-1 text-[14px] text-forest-700">{step.sub}</p>
      </div>

      {step.key === "look" && (
        <div className="grid grid-cols-2 gap-3">
          <Card><p className="text-[12px] text-forest-700">Saved across {p.look.goals} goals</p><p className="font-serif text-[24px]">{formatCents(p.look.savedCents, { cents: false })}</p></Card>
          <Card><p className="text-[12px] text-forest-700">{p.look.subs} subscriptions</p><p className="font-serif text-[24px]">{formatCents(p.look.subsMonthlyCents)}<span className="text-[13px]">/mo</span></p></Card>
        </div>
      )}

      {step.key === "check-in" && (
        <div className="space-y-3">
          <DuePlansCheck plans={p.due} />
          {p.last ? (
            <Card tone="cream">
              <p className="text-[13px] text-forest-700">Last week's small thing</p>
              <p className="font-serif text-[16px]">{p.last.text}</p>
              {lastDone ? <p role="status" className="mt-1 text-[13px]">Nice. That counts.</p>
                : <button className="mt-2 text-[13px] underline" onClick={() => start(async () => { await lastDoneAction(p.last!.id); setLastDone(true); })}>I did it</button>}
            </Card>
          ) : p.due.length === 0 && <p className="text-[14px] text-forest-700">Nothing to check this week. A clean slate.</p>}
        </div>
      )}

      {step.key === "pulse" && (
        <div role="radiogroup" aria-label="Confidence this week" className="grid grid-cols-5 gap-2">
          {PULSE.map((l, k) => (
            <button key={l} role="radio" aria-checked={pulse === k + 1} onClick={() => setPulse(k + 1)}
              className={`rounded-xl p-2 text-center ${pulse === k + 1 ? "bg-forest-800 text-cream-50" : "bg-sand-200"}`}>
              <span className="block font-serif text-[20px]">{k + 1}</span><span className="block text-[10px] leading-tight">{l}</span>
            </button>
          ))}
        </div>
      )}

      {step.key === "small-thing" && (
        <ul className="space-y-2">
          {SMALL_THINGS.map((t) => (
            <li key={t.text}><button aria-pressed={pick === t.text} onClick={() => setPick(t.text)}
              className={`w-full rounded-2xl p-3 text-left ${pick === t.text ? "bg-forest-800 text-cream-50" : "bg-sand-200"}`}>
              <span className="block text-[15px] font-semibold">{t.text}</span><span className="block text-[12px] opacity-80">{t.sub}</span>
            </button></li>
          ))}
        </ul>
      )}

      {step.key === "gratitude" && (
        <label className="block text-[14px]"><span className="sr-only">Your money moment</span>
          <textarea value={grat} onChange={(e) => setGrat(e.target.value)} rows={3} maxLength={500} placeholder="Packed lunch three days running…" className="w-full rounded-xl border border-line bg-cream-50 p-3" />
        </label>
      )}

      <div className="rounded-xl bg-sand-200 p-3 text-[13px]" data-testid="step-why">
        <p><span className="font-semibold">Why: </span>{step.line}</p>
        <details className="mt-1"><summary className="cursor-pointer underline">Read more</summary><p className="mt-2">{step.why}</p></details>
      </div>
      {err && <p role="status" className="rounded-xl bg-butter-100 p-3 text-[13px]">{err}</p>}

      {step.key === "pulse" ? <Button variant="dark" className="w-full" disabled={pending || pulse === null} onClick={() => next(() => pulseAction(p.ritualId, pulse!))}>Next</Button>
        : step.key === "small-thing" ? <Button variant="dark" className="w-full" disabled={pending || !pick} onClick={() => next(() => pickAction(p.ritualId, pick!))}>That's my one thing</Button>
        : step.key === "gratitude" ? <Button variant="dark" className="w-full" disabled={pending || !grat.trim()} onClick={() => start(async () => { try { await finishAction(p.ritualId, grat); setI(5); } catch { setErr("That didn't save. Mind trying again?"); } })}>Finish ritual</Button>
        : <Button variant="dark" className="w-full" disabled={pending} onClick={() => next()}>Next</Button>}
    </div>
  );
}
