import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { logEvent } from "@/lib/events";
import * as subs from "@/lib/subscriptions/service";
import { formatCents } from "@/lib/money";
import { timeAgo } from "@/lib/time";
import { Card, Eyebrow, Heading } from "@/components/ui";
import { DuePlansCheck } from "@/components/subscriptions/DuePlansCheck";
import { SubscriptionRow } from "@/components/subscriptions/SubscriptionRow";

export default async function SubscriptionsPage() {
  const me = await getCurrentUser();
  const db = await getDb();
  const now = new Date();
  const [review, due, ft] = await Promise.all([subs.getReview(db, me.id, now), subs.getDuePlans(db, me.id, now), subs.getFollowThrough(db, me.id)]);
  await logEvent(db, { userId: me.id, name: "subscription_review_opened" });

  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Subscription review</Eyebrow>
        <Heading>You using all of these?</Heading>
        <p className="mt-1 text-[14px] text-forest-700">No right answer. Keep what you love, and make a plan for anything you don't.</p>
      </div>

      <DuePlansCheck plans={due} />

      <Card tone="forest" className="flex items-end justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-sage-400">Every month</p>
          <p className="font-serif text-[32px] leading-none" data-testid="monthly-total">{formatCents(review.monthlyTotalCents)}</p>
        </div>
        <p className="text-right text-[12px] text-sage-400" data-testid="follow-through">
          Plans made: {ft.planned}<br />Followed through: {ft.done}
        </p>
      </Card>

      <ul className="divide-y divide-line">
        {review.items.map((i) => (
          <SubscriptionRow key={i.id} item={{ ...i, lastUsedLabel: i.lastUsedAt ? `Last used ${timeAgo(i.lastUsedAt, now)}` : "No recent use on record" }} />
        ))}
      </ul>
    </div>
  );
}
