"use client";
import { useState, useTransition } from "react";
import { setAutoTransferAction } from "@/app/(app)/goals/actions";
import { Button } from "@/components/ui";
import { Sheet } from "@/components/ui/Sheet";

const AMOUNTS = [2500, 5000, 10000, 25000];
const CAD = [["weekly", "Weekly"], ["biweekly", "Every 2 weeks"], ["monthly", "Monthly"]] as const;

/** Mock recurring transfer: presets only, one decision, then it runs on its own. */
export function AutoSave({ goalId, goalName, current }: { goalId: number; goalName: string; current?: { amountCents: number; cadence: string } | null }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(current?.amountCents ?? 2500);
  const [cadence, setCadence] = useState<(typeof CAD)[number][0]>((current?.cadence as "weekly") ?? "weekly");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button onClick={() => { setOpen(true); setDone(false); }} className="pressable text-[13px] underline">{current ? "Change auto-save" : "Set up auto-save"}</button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Auto-save to ${goalName}`}>
        <div className="space-y-4" data-testid={`autosave-${goalName}`}>
          {done ? <p role="status" className="text-[15px]">Done. It'll run on its own from here. No real money moves in this demo.</p> : <>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-forest-700">Amount</p>
            <div className="grid grid-cols-4 gap-2">{AMOUNTS.map((a) => (
              <button key={a} aria-pressed={amount === a} onClick={() => setAmount(a)} className={`pressable rounded-xl py-3 text-[15px] ${amount === a ? "bg-forest-800 text-cream-50" : "bg-sand-200"}`}>${a / 100}</button>
            ))}</div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-forest-700">How often</p>
            <div className="grid grid-cols-3 gap-2">{CAD.map(([k, l]) => (
              <button key={k} aria-pressed={cadence === k} onClick={() => setCadence(k)} className={`pressable rounded-xl py-3 text-[14px] ${cadence === k ? "bg-forest-800 text-cream-50" : "bg-sand-200"}`}>{l}</button>
            ))}</div>
            <Button variant="dark" disabled={pending} className="w-full py-4" onClick={() => start(async () => { await setAutoTransferAction(goalId, amount, cadence); setDone(true); })}>Save ${amount / 100} {CAD.find((c) => c[0] === cadence)![1].toLowerCase()}</Button>
          </>}
          <button onClick={() => setOpen(false)} className="w-full py-2 text-[14px] underline">Close</button>
        </div>
      </Sheet>
    </>
  );
}
