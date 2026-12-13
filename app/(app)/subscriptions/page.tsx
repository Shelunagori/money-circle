import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { logEvent } from "@/lib/events";
import * as subs from "@/lib/subscriptions/service";
import { Eyebrow, Heading } from "@/components/ui";
import { DuePlansCheck } from "@/components/subscriptions/DuePlansCheck";
import { SubscriptionList } from "@/components/subscriptions/SubscriptionList";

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

      <SubscriptionList items={review.items} monthlyTotalCents={review.monthlyTotalCents} planned={ft.planned} done={ft.done} now={now} />
    </div>
  );
}
