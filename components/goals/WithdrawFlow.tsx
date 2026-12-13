"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { startWithdrawalAction, completeWithdrawalAction } from "@/app/(app)/goals/actions";
import { formatCents, parseDollars } from "@/lib/money";
import { Button, Heading, ProgressBar } from "@/components/ui";

type Info = { goalName: string; pctNow: number; pctAfter: number; weeksOfSaving: number | null; leftAfterCents: number };
type Stage = { s: "amount" } | { s: "pause"; requested: number; info: Info } | { s: "less"; requested: number; info: Info } | { s: "done"; outcome: string; final: number };

const DONE_COPY: Record<string, (f: string) => string> = {
  withdrew_full: (f) => `${f} is on its way. Life happens, and that's what savings are for.`,
  withdrew_less: (f) => `${f} is on its way, and the rest stays working toward your goal.`,
  kept: () => "Your pot stays just as it was. Nice one.",
};

/** Pause, never block: shows what this money is for, then lets her take all, some, or none. */
export function WithdrawFlow({ goalId, goalName, balanceCents }: { goalId: number; goalName: string; balanceCents: number }) {
  const [stage, setStage] = useState<Stage>({ s: "amount" });
  const [input, setInput] = useState("");
  const [less, setLess] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const finish = (requested: number, final: number) => start(async () => {
    const r = await completeWithdrawalAction(goalId, requested, final);
    if (r.ok) setStage({ s: "done", outcome: r.outcome, final });
    else setErr(r.reason === "more_than_balance" ? `You have ${formatCents(balanceCents)} in this pot.` : "Please check the amount.");
  });

  if (stage.s === "amount") {
    return (
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        const c = parseDollars(input);
        if (!c) return setErr("Enter an amount.");
        if (c > balanceCents) return setErr(`You have ${formatCents(balanceCents)} in this pot.`);
        setErr(null);
        start(async () => { const r = await startWithdrawalAction(goalId, c); if (r.ok) setStage({ s: "pause", requested: c, info: r.info }); });
      }}>
        <Heading as="h2">How much would you like to take out?</Heading>
        <label htmlFor="amt" className="text-[13px] text-forest-700">From {goalName} · {formatCents(balanceCents)} available</label>
        <input id="amt" inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} placeholder="$0"
          className="w-full rounded-xl bg-cream-100 p-3 font-serif text-[24px] ring-1 ring-line focus:outline-2 focus:outline-forest-700" />
        {err && <p className="text-[13px]" role="alert">{err}</p>}
        <Button type="submit" variant="dark" className="w-full" disabled={pending}>Continue</Button>
      </form>
    );
  }

  if (stage.s === "pause") {
    const { info, requested } = stage;
    return (
      <div className="space-y-4" data-testid="pause-screen">
        <Heading as="h2">A quick pause before you go.</Heading>
        <div className="space-y-2 rounded-2xl bg-sand-200 p-4">
          <p className="text-[14px]">This money is for <strong>{info.goalName}</strong>.</p>
          <ProgressBar value={info.pctNow} max={100} label="Progress now" />
          <p className="text-[13px]">You're <strong>{info.pctNow}%</strong> of the way there. Taking {formatCents(requested)} would put you at <strong>{info.pctAfter}%</strong>.</p>
          {info.weeksOfSaving !== null && <p className="text-[13px] text-forest-700">That's about {info.weeksOfSaving} {info.weeksOfSaving === 1 ? "week" : "weeks"} of your automatic saving.</p>}
        </div>
        <p className="text-[13px] text-forest-700">Whatever you choose is fine. It's your money.</p>
        {/* Equal weight on purpose: no highlighted default (autonomy). The pause message does the work. */}
        <div className="space-y-2" data-testid="pause-choices">
          <Button variant="ghost" className="w-full" disabled={pending} onClick={() => finish(requested, requested)}>Withdraw {formatCents(requested)}</Button>
          <Button variant="ghost" className="w-full" onClick={() => setStage({ s: "less", requested, info })}>Withdraw less</Button>
          <Button variant="ghost" className="w-full" disabled={pending} onClick={() => finish(requested, 0)}>Keep it in {info.goalName}</Button>
        </div>
      </div>
    );
  }

  if (stage.s === "less") {
    const { requested } = stage;
    return (
      <form className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        const c = parseDollars(less);
        if (!c || c >= requested) return setErr(`Enter an amount below ${formatCents(requested)}.`);
        setErr(null); finish(requested, c);
      }}>
        <Heading as="h2">How much do you need right now?</Heading>
        <label htmlFor="less" className="sr-only">Smaller amount</label>
        <input id="less" inputMode="decimal" value={less} onChange={(e) => setLess(e.target.value)} placeholder={`Less than ${formatCents(requested)}`}
          className="w-full rounded-xl bg-cream-100 p-3 font-serif text-[24px] ring-1 ring-line focus:outline-2 focus:outline-forest-700" />
        {err && <p className="text-[13px]" role="alert">{err}</p>}
        <Button type="submit" variant="dark" className="w-full" disabled={pending}>Withdraw this amount</Button>
      </form>
    );
  }

  return (
    <div className="space-y-4" data-testid="withdraw-done" data-outcome={stage.outcome}>
      <Heading as="h2">All set.</Heading>
      <p className="text-[15px]">{DONE_COPY[stage.outcome](formatCents(stage.final))}</p>
      <Link href="/goals" className="underline">Back to goals</Link>
    </div>
  );
}
