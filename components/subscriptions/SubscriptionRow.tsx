"use client";
import { useState, useTransition } from "react";
import { planCancelAction } from "@/app/(app)/subscriptions/actions";
import { formatCents } from "@/lib/money";
import { Sheet } from "@/components/ui/Sheet";
import { shortDate } from "@/lib/subscriptions/cancel";

type Item = { id: number; name: string; monthlyCents: number; lastUsedLabel: string; maybeUnused: boolean; plan: { dueBy: string } | null; kept: boolean; canPlan: boolean };
const WHEN = [[3, "In 3 days"], [7, "This week"], [14, "In two weeks"]] as const;

export function SubscriptionRow({ item }: { item: Item }) {
  const [picking, setPicking] = useState(false);
  const [pending, start] = useTransition();
  return (
    <li className="py-3" data-testid={`sub-${item.name}`}>
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="font-serif text-[16px] font-semibold">{item.name}</p>
          <p className="text-[12px] text-forest-700">{item.lastUsedLabel}{item.maybeUnused && <span className="ml-2 rounded-full bg-sand-300 px-2 py-0.5">Not used lately</span>}</p>
        </div>
        <p className="font-serif text-[16px] tabular-nums">{formatCents(item.monthlyCents)}<span className="text-[12px] text-forest-700">/mo</span></p>
      </div>
      <div className="mt-2">
        {item.plan ? (
          <p className="text-[13px] text-forest-700" data-testid="plan-status">Planning to cancel by {shortDate(item.plan.dueBy)}. We'll check in then.</p>
        ) : item.kept ? (
          <p className="text-[13px] text-forest-700" data-testid="plan-status">You decided to keep this one.</p>
        ) : item.canPlan ? (
          <button className="pressable text-[13px] underline" onClick={() => setPicking(true)}>Plan to cancel</button>
        ) : null}
        <Sheet open={picking} onClose={() => setPicking(false)} title={`Cancel ${item.name} by…`}>
          <div className="space-y-3" role="group" aria-label={`When will you cancel ${item.name}?`}>
            <p className="text-[14px] text-forest-700">Pick a date that feels doable. Your next ritual will ask how it went, and "not yet" is a fine answer.</p>
            {WHEN.map(([d, label]) => (
              <button key={d} disabled={pending} onClick={() => start(async () => { await planCancelAction(item.id, d); setPicking(false); })}
                className="pressable block w-full rounded-2xl bg-sand-200 px-4 py-3.5 text-left text-[16px]">{label}</button>
            ))}
            <button className="w-full py-2 text-[14px] underline" onClick={() => setPicking(false)}>Never mind</button>
          </div>
        </Sheet>
      </div>
    </li>
  );
}
