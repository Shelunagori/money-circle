import Link from "next/link";
import { Target, Flame, Users, BookOpen, Receipt, Map, Heart } from "lucide-react";
import { getCurrentUser } from "@/lib/demo-user";
import { getDb } from "@/lib/db/client";
import { getOverview } from "@/lib/overview";
import { getOverview as getCircleOverview } from "@/lib/circle/service";
import { getThisWeeksRitual } from "@/lib/ritual/service";
import { getGoals } from "@/lib/goals/service";
import { getReview } from "@/lib/subscriptions/service";
import { formatCents } from "@/lib/money";
import { Card, Eyebrow, Heading, ProgressBar, Tile } from "@/components/ui";

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Home() {
  const me = await getCurrentUser();
  const db = await getDb();
  const [{ score, journey }, circle, ritual, goals, review] = await Promise.all([
    getOverview(db, me.id), getCircleOverview(db, me.id), getThisWeeksRitual(db, me.id), getGoals(db, me.id), getReview(db, me.id),
  ]);
  const ritualStatus = ritual?.completedAt ? "Done this week" : ritual?.stepsDone ? `${ritual.stepsDone} of 5 done` : "Not started this week";
  const circleStatus = circle ? `${circle.thisWeek.checkedIn.length} of ${circle.members.length} checked in` : "Not in a circle";
  const unused = review.items.filter((i) => i.maybeUnused && !i.plan).length;
  return (
    <div className="space-y-5">
      <div>
        <Heading>{greeting()}, {me?.name}.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">Ten calm minutes is plenty. Start wherever feels easy.</p>
      </div>

      <Link href="/score" className="block" data-testid="score-card">
        <Card tone="forest">
          <Eyebrow dark>Financial health score</Eyebrow>
          <div className="mt-2 flex items-end justify-between">
            <p className="font-serif text-[15px]">{score.label}</p>
            <p className="font-serif text-[40px] leading-none">{score.total}</p>
          </div>
          <div className="mt-3"><ProgressBar value={score.total} max={100} dark label="Score" /></div>
          <p className="mt-2 text-[12px] text-sage-400">See what makes it up</p>
        </Card>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/ritual"><Tile icon={Flame} title="Money Ritual" meta="5 steps · 10 min" status={ritualStatus} tone="butter" /></Link>
        <Link href="/goals"><Tile icon={Target} title="Goals" meta={`${goals.length} pots`} status={`${formatCents(goals.reduce((a, g) => a + g.balanceCents, 0), { cents: false })} saved`} /></Link>
        <Link href="/circle"><Tile icon={Users} title="Your circle" meta={circle?.circleName ?? "Sunday Circle"} status={circleStatus} tone="forest" /></Link>
        <Link href="/learn"><Tile icon={BookOpen} title="Learn" meta="Bite-size lessons" /></Link>
        <Link href="/subscriptions"><Tile icon={Receipt} title="Subscriptions" meta="You using all of these?" status={unused ? `${unused} not used lately` : "All in use"} /></Link>
        <Link href="/journey"><Tile icon={Map} title="Your journey" meta={journey.current ? `Step ${journey.current} of 4` : "All steps done"} /></Link>
        <Link href="/gratitude"><Tile icon={Heart} title="Gratitude" meta="Moments worth keeping" tone="forest" /></Link>
      </div>
    </div>
  );
}
