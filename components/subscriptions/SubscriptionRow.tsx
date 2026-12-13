"use client";
import { useState, useTransition } from "react";
import { planCancelAction } from "@/app/(app)/subscriptions/actions";
import { formatCents } from "@/lib/money";

type Item = { id: number; name: string; monthlyCents: number; lastUsedLabel: string; maybeUnused: boolean; plan: { dueBy: string } | null };
const WHEN = [[3, "In 3 days"], [7, "This week"], [14, "In two weeks"]] as const;
const fmtDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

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
          <p className="text-[13px] text-forest-700">Planning to cancel by {fmtDate(item.plan.dueBy)}. We'll check in then.</p>
        ) : picking ? (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`When will you cancel ${item.name}?`}>
            <span className="text-[13px]">Cancel by…</span>
            {WHEN.map(([d, label]) => (
              <button key={d} disabled={pending} onClick={() => start(async () => { await planCancelAction(item.id, d); setPicking(false); })}
                className="rounded-full bg-butter-100 px-3 py-1 text-[13px] hover:bg-butter-400">{label}</button>
            ))}
            <button className="text-[13px] underline" onClick={() => setPicking(false)}>Never mind</button>
          </div>
        ) : (
          <button className="text-[13px] underline" onClick={() => setPicking(true)}>Plan to cancel</button>
        )}
      </div>
    </li>
  );
}
