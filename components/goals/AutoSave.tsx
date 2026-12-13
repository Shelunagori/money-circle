"use client";
import { useState, useTransition } from "react";
import { setAutoTransferAction } from "@/app/(app)/goals/actions";
import { Button } from "@/components/ui";

const AMOUNTS = [2500, 5000, 10000, 25000];
const CAD = [["weekly", "Weekly"], ["biweekly", "Every 2 weeks"], ["monthly", "Monthly"]] as const;

/** Mock recurring transfer: presets only, one decision, then it runs on its own. */
export function AutoSave({ goalId, goalName, current }: { goalId: number; goalName: string; current?: { amountCents: number; cadence: string } | null }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(current?.amountCents ?? 2500);
  const [cadence, setCadence] = useState<(typeof CAD)[number][0]>((current?.cadence as "weekly") ?? "weekly");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (!open) return <button onClick={() => { setOpen(true); setDone(false); }} className="text-[13px] underline">{current ? "Change auto-save" : "Set up auto-save"}</button>;
  return (
    <div className="mt-2 w-full space-y-3 rounded-xl bg-cream-50 p-3" data-testid={`autosave-${goalName}`}>
      {done ? <p role="status" className="text-[14px]">Done. It'll run on its own from here. No real money moves in this demo.</p> : <>
        <p className="text-[13px] font-semibold">How much?</p>
        <div className="flex flex-wrap gap-2">{AMOUNTS.map((a) => (
          <button key={a} aria-pressed={amount === a} onClick={() => setAmount(a)} className={`rounded-full px-3 py-1 text-[13px] ${amount === a ? "bg-forest-800 text-cream-50" : "bg-sand-200"}`}>${a / 100}</button>
        ))}</div>
        <p className="text-[13px] font-semibold">How often?</p>
        <div className="flex flex-wrap gap-2">{CAD.map(([k, l]) => (
          <button key={k} aria-pressed={cadence === k} onClick={() => setCadence(k)} className={`rounded-full px-3 py-1 text-[13px] ${cadence === k ? "bg-forest-800 text-cream-50" : "bg-sand-200"}`}>{l}</button>
        ))}</div>
        <Button variant="dark" disabled={pending} className="w-full" onClick={() => start(async () => { await setAutoTransferAction(goalId, amount, cadence); setDone(true); })}>Save ${amount / 100} {CAD.find((c) => c[0] === cadence)![1].toLowerCase()}</Button>
      </>}
      <button onClick={() => setOpen(false)} className="text-[13px] underline">Close</button>
    </div>
  );
}
