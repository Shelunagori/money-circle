import { formatCents } from "@/lib/money";
import { timeAgo } from "@/lib/time";
import { Card } from "@/components/ui";
import { SubscriptionRow } from "./SubscriptionRow";

type Item = { id: number; name: string; monthlyCents: number; lastUsedAt: Date | null; maybeUnused: boolean; plan: { dueBy: string } | null; kept: boolean; canPlan: boolean };

/** Monthly total + rows, or an empty state: never a bare "$0.00". */
export function SubscriptionList({ items, monthlyTotalCents, planned, done, now }: { items: Item[]; monthlyTotalCents: number; planned: number; done: number; now: Date }) {
  if (!items.length) {
    return (
      <div data-testid="subs-empty"><Card className="space-y-1 text-center">
        <p className="font-serif text-[18px] font-semibold">No subscriptions yet</p>
        <p className="text-[14px] text-forest-700">When a regular charge shows up, it'll appear here so you can decide if it's earning its place.</p>
        {done > 0 && <p className="text-[12px] text-forest-700">You've cancelled {done} along the way.</p>}
      </Card></div>
    );
  }
  return (
    <>
      <Card tone="forest" className="flex items-end justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-sage-400">Every month</p>
          <p className="font-serif text-[32px] leading-none" data-testid="monthly-total">{formatCents(monthlyTotalCents)}</p>
        </div>
        <p className="text-right text-[12px] text-sage-400" data-testid="follow-through">
          Plans made: {planned}<br />Followed through: {done}
        </p>
      </Card>
      <ul className="divide-y divide-line">
        {items.map((i) => (
          <SubscriptionRow key={i.id} item={{ ...i, lastUsedLabel: i.lastUsedAt ? `Last used ${timeAgo(i.lastUsedAt, now)}` : "No recent use on record" }} />
        ))}
      </ul>
    </>
  );
}
