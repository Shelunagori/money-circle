import Link from "next/link";
import { ChevronRight, Users, Receipt, Map, BookOpen, Heart, ArrowRight, Check } from "lucide-react";
import { getCurrentUser } from "@/lib/demo-user";
import { getDb } from "@/lib/db/client";
import { getOverview } from "@/lib/overview";
import { getOverview as getCircleOverview } from "@/lib/circle/service";
import { getThisWeeksRitual } from "@/lib/ritual/service";
import { getGoals } from "@/lib/goals/service";
import { getReview } from "@/lib/subscriptions/service";
import { RITUAL_STEPS } from "@/lib/ritual/steps";
import { formatCents } from "@/lib/money";
import { photo } from "@/lib/photos";
import { goalPhoto } from "@/content/photos";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { Photo } from "@/components/ui/Photo";
import { ProgressBar } from "@/components/ui";

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Row({ href, icon: Icon, title, status }: { href: string; icon: typeof Users; title: string; status: string }) {
  return (
    <li>
      <Link href={href} className="pressable flex items-center gap-3 px-4 py-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sand-200"><Icon size={18} strokeWidth={1.6} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{title}</span>
          <span className="block truncate text-[13px] text-forest-700">{status}</span>
        </span>
        <ChevronRight size={18} className="text-forest-700" aria-hidden />
      </Link>
    </li>
  );
}

export default async function Home() {
  const me = await getCurrentUser();
  const db = await getDb();
  const [{ score, journey }, circle, ritual, goals, review] = await Promise.all([
    getOverview(db, me.id), getCircleOverview(db, me.id), getThisWeeksRitual(db, me.id), getGoals(db, me.id), getReview(db, me.id),
  ]);
  const done = ritual?.completedAt ? 5 : ritual?.stepsDone ?? 0;
  const next = done >= 5 ? null : RITUAL_STEPS[done];
  const unused = review.items.filter((i) => i.maybeUnused && i.canPlan).length;
  const hero = photo("hero");

  return (
    <div className="space-y-6">
      <LargeTitle title={`${greeting()}, ${me.name}.`} sub="Ten calm minutes is plenty." />

      {/* 1. This week: the one thing to do */}
      <section aria-label="This week" data-testid="this-week" className="overflow-hidden rounded-[var(--radius-card)] bg-forest-800 text-cream-100">
        <div className="flex">
          <Photo photo={hero} decorative priority sizes="(min-width: 640px) 160px, 38vw" className="w-[38%] shrink-0" />
          <div className="flex-1 p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-sage-400">This week</p>
            <p className="mt-1 font-serif text-[22px] font-bold leading-tight">Money Ritual</p>
            <p className="mt-2 font-serif text-[34px] font-bold leading-none tabular-nums" data-testid="ritual-progress">{done}<span className="text-[18px] text-sage-400"> / 5</span></p>
            <p className="text-[12px] text-cream-100/85">steps done</p>
          </div>
        </div>
        <div className="space-y-3 px-4 pb-4 pt-3">
          <div className="flex gap-1" aria-hidden>
            {RITUAL_STEPS.map((s, i) => <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i < done ? "bg-butter-400" : "bg-forest-700"}`} />)}
          </div>
          {next ? (
            <Link href="/ritual" className="pressable flex items-center justify-between gap-3 rounded-2xl bg-butter-100 px-4 py-3 text-forest-900">
              <span className="min-w-0">
                <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-forest-700">Next step</span>
                <span className="block truncate font-serif text-[16px] font-semibold">{next.title}</span>
              </span>
              <ArrowRight size={20} aria-hidden />
            </Link>
          ) : (
            <Link href="/circle?share=ritual" className="pressable flex items-center justify-between gap-3 rounded-2xl bg-butter-100 px-4 py-3 text-forest-900">
              <span className="flex items-center gap-2 font-serif text-[16px] font-semibold"><Check size={18} aria-hidden /> Done for this week</span>
              <span className="text-[13px]">Tell your circle</span>
            </Link>
          )}
        </div>
      </section>

      {/* 2. Score */}
      <Link href="/score" className="pressable block rounded-[var(--radius-card)] bg-sand-200 p-4" data-testid="score-card">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-forest-700">Financial health score</p>
            <p className="mt-1 text-[17px] font-semibold">{score.label}</p>
          </div>
          <p className="font-serif text-[44px] font-bold leading-none tabular-nums">{score.total}</p>
        </div>
        <div className="mt-3"><ProgressBar value={score.total} max={100} label="Score" /></div>
        <p className="mt-2 flex items-center gap-1 text-[12px] text-forest-700">See what makes it up <ChevronRight size={14} aria-hidden /></p>
      </Link>

      {/* 3. Goals: photo beside the number */}
      <section aria-label="Your goals" className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-[20px] font-bold">Your goals</h2>
          <Link href="/goals" className="text-[13px] underline">See all</Link>
        </div>
        <ul className="rail -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
          {goals.map((g) => {
            const pct = Math.round((g.balanceCents / g.targetCents) * 100);
            return (
              <li key={g.id} className="w-[46%] shrink-0">
                <Link href="/goals" className="pressable block overflow-hidden rounded-2xl bg-sand-200">
                  <Photo photo={photo(goalPhoto(g.name))} decorative sizes="(min-width: 640px) 180px, 46vw" className="h-20" />
                  <div className="p-3">
                    <p className="truncate text-[14px] font-semibold">{g.name}</p>
                    <p className="font-serif text-[18px] tabular-nums">{formatCents(g.balanceCents, { cents: false })}</p>
                    <div className="mt-1.5"><ProgressBar value={g.balanceCents} max={g.targetCents} label={`${g.name} progress`} /></div>
                    <p className="mt-1 text-[12px] text-forest-700">{pct}% of {formatCents(g.targetCents, { cents: false })}</p>
                  </div>
                </Link>
              </li>
            );
          })}
          <li className="w-[30%] shrink-0">
            <Link href="/goals/new" className="pressable flex h-full min-h-[160px] items-center justify-center rounded-2xl border border-dashed border-forest-700 text-[14px]">+ New goal</Link>
          </li>
        </ul>
      </section>

      {/* 4. Everything else, as a short list */}
      <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-cream-100" aria-label="More">
        <Row href="/circle" icon={Users} title={circle?.circleName ?? "Your circle"} status={circle ? `${circle.thisWeek.checkedIn.length} of ${circle.members.length} checked in this week` : "Not in a circle right now"} />
        <Row href="/subscriptions" icon={Receipt} title="Subscriptions" status={unused ? `${unused} not used lately` : "Everything here gets used"} />
        <Row href="/journey" icon={Map} title="Your money journey" status={journey.current ? `Step ${journey.current} of 4` : "All four steps done"} />
        <Row href="/learn" icon={BookOpen} title="Learn" status="Bite-size lessons, at your pace" />
        <Row href="/gratitude" icon={Heart} title="Gratitude journal" status="Money moments worth keeping" />
      </ul>
    </div>
  );
}
