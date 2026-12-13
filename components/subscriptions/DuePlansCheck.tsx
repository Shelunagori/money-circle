"use client";
import { useState, useTransition } from "react";
import { checkPlanAction } from "@/app/(app)/subscriptions/actions";
import { formatCents } from "@/lib/money";
import { notYetReply } from "@/lib/subscriptions/cancel";

type Due = { id: number; subscriptionName: string; monthlyCents: number; dueBy: string };
type Answer = "done" | "not_yet" | "dropped";
const REPLY = { done: "Lovely. That's one less thing quietly charging you.", dropped: "Fair enough. Keeping it is a real choice too." } as const;
const reply = (a: { answer: Answer; dueBy: string }) => (a.answer === "not_yet" ? notYetReply(a.dueBy) : REPLY[a.answer]);

/** "Did it happen?" Used on the subscriptions screen and, later, inside the ritual. */
export function DuePlansCheck({ plans }: { plans: Due[] }) {
  const [answered, setAnswered] = useState<Record<number, { answer: Answer; dueBy: string }>>({});
  const [pending, start] = useTransition();
  // Keep plans she answered here on screen after the server refresh drops them, so she sees the reply.
  // Anything else comes straight from the server, so a stale, unanswered card can never linger.
  const [seen, setSeen] = useState(plans);
  const merged = [...seen, ...plans.filter((p) => !seen.some((x) => x.id === p.id))];
  if (merged.length !== seen.length) setSeen(merged);
  const shown = merged.filter((p) => answered[p.id] || plans.some((x) => x.id === p.id));
  if (!shown.length) return null;
  return (
    <section className="space-y-3 rounded-2xl bg-butter-100 p-4" aria-label="Did it happen?" data-testid="due-plans">
      <p className="font-serif text-[18px] font-bold">Did it happen?</p>
      {shown.map((p) => (
        <div key={p.id} className="space-y-2 border-t border-butter-400/50 pt-2 first:border-0 first:pt-0" data-testid={`due-${p.id}`}>
          <p className="text-[14px]">You planned to cancel <strong>{p.subscriptionName}</strong> ({formatCents(p.monthlyCents)}/mo).</p>
          {answered[p.id] ? (
            <p className="text-[13px] text-forest-700" role="status">{reply(answered[p.id])}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {([["done", "Yes, it's cancelled"], ["not_yet", "Not yet"], ["dropped", "I'm keeping it"]] as const).map(([a, label]) => (
                <button key={a} disabled={pending} onClick={() => start(async () => { const r = await checkPlanAction(p.id, a); setAnswered((x) => ({ ...x, [p.id]: { answer: a, dueBy: r.dueBy } })); })}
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
