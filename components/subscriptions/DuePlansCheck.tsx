"use client";
import { useState, useTransition } from "react";
import { checkPlanAction } from "@/app/(app)/subscriptions/actions";
import { formatCents } from "@/lib/money";

type Due = { id: number; subscriptionName: string; monthlyCents: number; dueBy: string };
const REPLY = { done: "Lovely. That's one less thing quietly charging you.", not_yet: "No problem. We'll ask again next week.", dropped: "Fair enough. Keeping it is a real choice too." } as const;

/** "Did it happen?" Used on the subscriptions screen and, later, inside the ritual. */
export function DuePlansCheck({ plans }: { plans: Due[] }) {
  const [answered, setAnswered] = useState<Record<number, keyof typeof REPLY>>({});
  const [pending, start] = useTransition();
  // Keep answered plans on screen after the server refresh drops them, so she sees the reply.
  const [seen, setSeen] = useState(plans);
  const shown = [...seen, ...plans.filter((p) => !seen.some((x) => x.id === p.id))];
  if (shown.length !== seen.length) setSeen(shown);
  if (!shown.length) return null;
  return (
    <section className="space-y-3 rounded-2xl bg-butter-100 p-4" aria-label="Did it happen?" data-testid="due-plans">
      <p className="font-serif text-[18px] font-bold">Did it happen?</p>
      {shown.map((p) => (
        <div key={p.id} className="space-y-2 border-t border-butter-400/50 pt-2 first:border-0 first:pt-0" data-testid={`due-${p.id}`}>
          <p className="text-[14px]">You planned to cancel <strong>{p.subscriptionName}</strong> ({formatCents(p.monthlyCents)}/mo).</p>
          {answered[p.id] ? (
            <p className="text-[13px] text-forest-700" role="status">{REPLY[answered[p.id]]}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {([["done", "Yes, it's cancelled"], ["not_yet", "Not yet"], ["dropped", "I'm keeping it"]] as const).map(([a, label]) => (
                <button key={a} disabled={pending} onClick={() => start(async () => { await checkPlanAction(p.id, a); setAnswered((x) => ({ ...x, [p.id]: a })); })}
                  className={`rounded-full px-3 py-1.5 text-[13px] ${a === "done" ? "bg-forest-800 text-cream-100" : "bg-cream-50 text-forest-800 ring-1 ring-line"}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
