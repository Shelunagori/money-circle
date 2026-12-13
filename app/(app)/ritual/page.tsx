import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as r from "@/lib/ritual/service";
import { getReview, getDuePlans } from "@/lib/subscriptions/service";
import { getGoals } from "@/lib/goals/service";
import { RitualFlow } from "@/components/ritual/RitualFlow";
import { photo } from "@/lib/photos";

export default async function RitualPage() {
  const me = await getCurrentUser();
  const db = await getDb();
  const now = new Date();
  const ritual = await r.startRitual(db, me.id, now);
  const [review, due, goals, last, current] = await Promise.all([
    getReview(db, me.id, now), getDuePlans(db, me.id, now), getGoals(db, me.id), r.getLastSmallThing(db, me.id, now), r.getThisWeeksSmallThing(db, me.id, now),
  ]);
  return (
    <RitualFlow
      ritualId={ritual.id} completed={!!ritual.completedAt} startAt={Math.min(ritual.stepsDone, 4)}
      look={{ goals: goals.map((g) => ({ name: g.name, cents: g.balanceCents })), subsMonthlyCents: review.monthlyTotalCents, subs: review.items.length }}
      bg={photo("water")}
      due={due} last={last ? { id: last.id, text: last.text, done: last.done } : null} picked={current?.text ?? null}
    />
  );
}
