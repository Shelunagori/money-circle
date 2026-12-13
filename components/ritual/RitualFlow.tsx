"use client";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, ArrowRight, X, PiggyBank, Receipt, Check } from "lucide-react";
import { RITUAL_STEPS, SMALL_THINGS } from "@/lib/ritual/steps";
import { stepAction, pulseAction, pickAction, lastDoneAction, finishAction } from "@/app/(app)/ritual/actions";
import { DuePlansCheck } from "@/components/subscriptions/DuePlansCheck";
import { Photo } from "@/components/ui/Photo";
import { formatCents } from "@/lib/money";
import type { PhotoProps } from "@/lib/photos";

type Props = {
  ritualId: number; completed: boolean; startAt: number; bg: PhotoProps;
  look: { goals: { name: string; cents: number }[]; subsMonthlyCents: number; subs: number };
  due: { id: number; subscriptionName: string; monthlyCents: number; dueBy: string }[];
  last: { id: number; text: string; done: boolean } | null; picked: string | null;
};

const PULSE = ["Not at all", "A little", "Somewhat", "Fairly", "Very"];
const STEP_LABEL = { look: "Open accounts", "check-in": "Check in", pulse: "Confidence", "small-thing": "One small thing", gratitude: "Gratitude" } as const;
const card = "rounded-2xl bg-sand-200 text-ink-900";

/** The ritual as a full-screen card flow: back, progress and "n / 5" on top, one card per step, Continue at the bottom. */
export function RitualFlow(p: Props) {
  const [i, setI] = useState(p.completed ? 5 : p.startAt);
  const [pulse, setPulse] = useState<number | null>(null);
  const [pick, setPick] = useState(p.picked);
  const [lastDone, setLastDone] = useState(p.last?.done ?? false);
  const [grat, setGrat] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => setRoot(document.getElementById("sheet-root")), []);

  const step = i < 5 ? RITUAL_STEPS[i] : null;
  // Actions return { ok: false } for refused input; treat that like a failed save.
  const must = (r: { ok: boolean } | undefined) => { if (r && !r.ok) throw new Error("refused"); };
  const next = (before?: () => Promise<{ ok: boolean } | undefined>) => start(async () => {
    setErr("");
    try { if (before) must(await before()); must(await stepAction(p.ritualId, i + 1)); setI(i + 1); }
    catch { setErr("That didn't save. Mind trying again?"); }
  });
  const finish = () => start(async () => {
    setErr("");
    try { must(await finishAction(p.ritualId, grat)); setI(5); } catch { setErr("That didn't save. Mind trying again?"); }
  });

  const cta = !step ? null
    : step.key === "pulse" ? { label: "Continue", disabled: pulse === null, run: () => next(() => pulseAction(p.ritualId, pulse!)) }
    : step.key === "small-thing" ? { label: "Continue", disabled: !pick, run: () => next(() => pickAction(p.ritualId, pick!)) }
    : step.key === "gratitude" ? { label: "Finish ritual", disabled: !grat.trim(), run: finish }
    : { label: "Continue", disabled: false, run: () => next() };

  if (!root) return <div className="min-h-[60vh]" aria-busy="true" />;
  return createPortal(
    // Covers the whole phone frame (header and tab bar included): a focused flow with its own way out.
    <div className="pointer-events-auto absolute inset-0 z-30 flex flex-col overflow-hidden bg-forest-900 text-cream-50" data-testid="ritual-screen">
      <Photo photo={p.bg} decorative priority sizes="(min-width: 640px) 400px, 100vw" className="absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink-900/55 via-ink-900/45 to-ink-900/80" aria-hidden />

      <div className="relative flex items-center gap-3 px-5 pb-2 pt-4">
        {step && i > 0 && !p.completed ? (
          <button onClick={() => setI(i - 1)} aria-label="Previous step" className="pressable flex size-9 items-center justify-center rounded-full bg-cream-50/15 ring-1 ring-cream-50/30"><ArrowLeft size={18} /></button>
        ) : (
          <Link href="/" aria-label="Close the ritual" className="pressable flex size-9 items-center justify-center rounded-full bg-cream-50/15 ring-1 ring-cream-50/30"><X size={18} /></Link>
        )}
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-50/20" role="progressbar" aria-label="Ritual progress" aria-valuemin={0} aria-valuemax={5} aria-valuenow={Math.min(i + (step ? 1 : 0), 5)}>
          <div className="progress-fill h-full rounded-full bg-butter-100" style={{ width: `${(Math.min(i + (step ? 1 : 0), 5) / 5) * 100}%` }} />
        </div>
        <span className="w-9 text-right text-[13px] tabular-nums text-cream-50/85" data-testid="step-counter">{step ? `${i + 1} / 5` : "5 / 5"}</span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {!step ? (
          <div key="done" className="step-enter space-y-5 pt-6" data-testid="ritual-done">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-cream-50/75">Money Ritual · complete</p>
            <h1 className="font-serif text-[34px] font-semibold italic leading-[1.1]">That's your ritual for this week.</h1>
            <p className="text-[15px] text-cream-50/85">Ten calm minutes, done. See you next week.</p>
            <div className="grid gap-3 pt-2">
              <Link href="/circle?share=ritual" className="pressable rounded-full bg-butter-100 px-5 py-3.5 text-center font-serif text-[16px] font-semibold text-forest-900">Tell your circle</Link>
              <Link href="/gratitude" className="pressable rounded-full px-5 py-3.5 text-center font-serif text-[16px] font-semibold ring-1 ring-cream-50/40">See your gratitude journal</Link>
              <Link href="/" className="py-2 text-center text-[14px] underline">Back to home</Link>
            </div>
          </div>
        ) : (
          <div key={step.key} className="step-enter space-y-4 pt-3" data-testid={`ritual-step-${step.key}`}>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-cream-50/75">Step {i + 1} · {STEP_LABEL[step.key]}</p>
              <h1 className="mt-1.5 font-serif text-[30px] font-semibold italic leading-[1.12]">{step.title}</h1>
              <p className="mt-1 text-[14px] text-cream-50/80">{step.sub}</p>
            </div>

            {step.key === "look" && (
              <ul className="space-y-2.5">
                {p.look.goals.map((g) => (
                  <li key={g.name} className={`${card} flex items-center gap-3 px-4 py-3.5`}>
                    <span className="flex size-9 items-center justify-center rounded-xl bg-butter-100"><PiggyBank size={18} strokeWidth={1.6} aria-hidden /></span>
                    <span className="flex-1 text-[15px] font-semibold">{g.name}</span>
                    <span className="font-serif text-[16px] tabular-nums">{formatCents(g.cents, { cents: false })}</span>
                  </li>
                ))}
                {p.look.subs > 0 && <li className={`${card} flex items-center gap-3 px-4 py-3.5`}>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-sand-300"><Receipt size={18} strokeWidth={1.6} aria-hidden /></span>
                  <span className="flex-1 text-[15px] font-semibold">{p.look.subs} subscriptions</span>
                  <span className="font-serif text-[16px] tabular-nums">{formatCents(p.look.subsMonthlyCents)}<span className="text-[12px]">/mo</span></span>
                </li>}
              </ul>
            )}

            {step.key === "check-in" && (
              <div className="space-y-3 text-ink-900">
                <DuePlansCheck plans={p.due} />
                {p.last ? (
                  <div className={`${card} p-4`}>
                    <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">Last week's small thing</p>
                    <p className="mt-1 font-serif text-[17px]">{p.last.text}</p>
                    {lastDone ? <p role="status" className="mt-2 flex items-center gap-1.5 text-[14px]"><Check size={16} aria-hidden /> Nice. That counts.</p>
                      : <button className="pressable mt-3 rounded-full bg-forest-800 px-4 py-2 text-[14px] text-cream-100" onClick={() => start(async () => { await lastDoneAction(p.last!.id); setLastDone(true); })}>I did it</button>}
                  </div>
                ) : p.due.length === 0 && <p className={`${card} p-4 text-[14px]`}>Nothing to check this week. A clean slate.</p>}
              </div>
            )}

            {step.key === "pulse" && (
              <div role="radiogroup" aria-label="Confidence this week" className="grid grid-cols-5 gap-2">
                {PULSE.map((l, k) => (
                  <button key={l} role="radio" aria-checked={pulse === k + 1} onClick={() => setPulse(k + 1)}
                    className={`pressable rounded-2xl px-1 py-3 text-center ${pulse === k + 1 ? "bg-butter-100 text-forest-900 ring-2 ring-butter-400" : "bg-sand-200 text-ink-900"}`}>
                    <span className="block font-serif text-[24px] leading-none">{k + 1}</span><span className="mt-1 block text-[10px] leading-tight">{l}</span>
                  </button>
                ))}
              </div>
            )}

            {step.key === "small-thing" && (
              <>
                <div className={`flex min-h-[76px] items-center justify-center rounded-2xl border border-dashed px-4 py-3 text-center ${pick ? "border-butter-400 bg-butter-100/15" : "border-cream-50/40"}`} data-testid="focus-slot">
                  {pick ? <p className="font-serif text-[18px] italic">{pick}</p> : <p className="text-[14px] text-cream-50/80">Pick one below. It becomes your focus for the week.</p>}
                </div>
                <ul className="space-y-2.5">
                  {SMALL_THINGS.map((t) => (
                    <li key={t.text}><button aria-pressed={pick === t.text} onClick={() => setPick(t.text)}
                      className={`pressable w-full rounded-2xl px-4 py-3 text-left ${pick === t.text ? "bg-butter-100 text-forest-900 ring-2 ring-butter-400" : "bg-sand-200 text-ink-900"}`}>
                      <span className="block text-[15px] font-semibold">{t.text}</span><span className="block text-[12px] text-forest-700">{t.sub}</span>
                    </button></li>
                  ))}
                </ul>
              </>
            )}

            {step.key === "gratitude" && (
              <label className="block"><span className="sr-only">Your money moment</span>
                <textarea value={grat} onChange={(e) => setGrat(e.target.value)} rows={4} maxLength={500} placeholder="Packed lunch three days running…"
                  className="w-full rounded-2xl bg-white p-4 text-[15px] text-ink-900 placeholder:text-forest-700/70" />
              </label>
            )}

            <div className="rounded-2xl bg-cream-50/12 p-3.5 text-[13px] ring-1 ring-cream-50/20" data-testid="step-why">
              <p><span className="font-semibold">Why: </span>{step.line}</p>
              <details className="mt-1"><summary className="cursor-pointer underline">Read more</summary><p className="mt-2 text-cream-50/90">{step.why}</p></details>
            </div>
            {err && <p role="status" className="rounded-2xl bg-butter-100 p-3 text-[13px] text-forest-900">{err}</p>}
          </div>
        )}
      </div>

      {cta && (
        <div className="relative px-5 pb-5 pt-2">
          <button onClick={cta.run} disabled={pending || cta.disabled}
            className="pressable flex w-full items-center justify-center gap-2 rounded-full bg-butter-100 py-4 font-serif text-[17px] font-semibold text-forest-900 disabled:opacity-60">
            {cta.label} <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>,
    root,
  );
}
