import { Lock, Sprout } from "lucide-react";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import * as circle from "@/lib/circle/service";
import { getLesson } from "@/content/lessons";
import { timeAgo } from "@/lib/time";
import { Card, Eyebrow, Heading, ProgressBar } from "@/components/ui";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { Composer } from "@/components/circle/Composer";
import { PostCard } from "@/components/circle/PostCard";
import { MemberRow } from "@/components/circle/MemberRow";
import { CircleSettings } from "@/components/circle/CircleSettings";
import { Avatar } from "@/components/circle/Avatar";
import { rejoinAction } from "./actions";

export default async function CirclePage({ searchParams }: { searchParams: Promise<{ share?: string }> }) {
  const { share } = await searchParams;
  const me = await getCurrentUser();
  const db = await getDb();
  const overview = await circle.getOverview(db, me.id);

  if (!overview) {
    return (
      <div className="space-y-4">
        <Eyebrow>Your circle</Eyebrow>
        <Heading>You've stepped away for now.</Heading>
        <p className="text-[14px] text-forest-700">That's okay. Your circle will be glad to see you whenever you're ready.</p>
        <form action={rejoinAction}><button className="rounded-full bg-butter-100 px-5 py-3 font-serif font-semibold">Rejoin my circle</button></form>
      </div>
    );
  }

  const [feed, nudges, muted] = await Promise.all([circle.getFeed(db, me.id), circle.getNudgesFor(db, me.id), circle.getMuted(db, me.id)]);
  const lesson = share?.startsWith("lesson:") ? getLesson(share.slice(7)) : undefined;
  const { thisWeek, streak, members } = overview;
  const now = new Date();

  return (
    <div className="space-y-5">
      <LargeTitle eyebrow="Your circle" title={overview.circleName} sub={`${thisWeek.checkedIn.length} of ${members.length} checked in this week`} />
      <p className="-mt-2 flex items-start gap-2 rounded-xl bg-sand-300 px-3 py-2 text-[13px] leading-snug text-forest-800" data-testid="circle-private">
        <Lock size={15} strokeWidth={1.8} className="mt-0.5 shrink-0" aria-hidden />
        <span><strong>Private.</strong> Only the {members.length} people in this circle see what's shared here. Nothing is public, and amounts stay off by default.</span>
      </p>
      <ul className="rail -mx-5 flex gap-4 overflow-x-auto px-5" aria-label="Members">
        {members.map((m) => (
          <li key={m.id} className="flex w-14 shrink-0 flex-col items-center gap-1.5 text-center">
            <span className={`rounded-full p-[3px] ${m.checkedIn ? "bg-butter-400" : "bg-line"}`}>
              <span className="block rounded-full bg-cream-50 p-[2px]"><Avatar name={m.name} color={m.avatarColor} size={46} /></span>
            </span>
            <span className="text-[12px] leading-tight">{m.id === me.id ? "You" : m.name}</span>
            <span className="sr-only">{m.checkedIn ? "checked in" : "not yet checked in"}</span>
          </li>
        ))}
      </ul>

      <Card tone="forest" className="space-y-2.5">
        <div className="flex items-center gap-2" data-testid="streak">
          <Sprout size={20} strokeWidth={1.5} className="text-butter-400" aria-hidden />
          <p className="font-serif text-[18px]">{streak > 0 ? `${streak}-week circle streak` : "A fresh week together"}</p>
        </div>
        <p className="text-[13px] text-cream-100">
          {thisWeek.met ? "The circle showed up this week. Lovely." : `${thisWeek.checkedIn.length} of ${thisWeek.needed} check-ins this week keep it growing. Everyone counts, nobody's on the hook.`}
        </p>
        <ProgressBar value={Math.min(thisWeek.checkedIn.length, thisWeek.needed)} max={thisWeek.needed} dark label="This week's circle check-ins" />
      </Card>

      {nudges.length > 0 && (
        <div className="rounded-2xl bg-butter-100 p-4 text-[14px]" data-testid="nudge-received">
          {nudges.map((n, i) => <p key={i}>{n.text}</p>)}
        </div>
      )}

      <Composer lessonSlug={lesson?.slug} lessonTitle={lesson?.title} initialKind={share === "ritual" ? "one_small_thing" : undefined} />

      <section aria-label="Circle feed" className="space-y-3">
        {feed.length === 0 ? (
          <p className="text-[14px] text-forest-700">It's quiet here. Someone has to go first, and it's lovely when they do.</p>
        ) : feed.map((p) => <PostCard key={p.id} post={p} ago={timeAgo(p.at, now)} />)}
      </section>

      <section aria-label="Members this week">
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">This week</p>
        <ul className="divide-y divide-line">{members.map((m) => <MemberRow key={m.id} m={m} isMe={m.id === me.id} />)}</ul>
      </section>

      <CircleSettings muted={muted} circleName={overview.circleName} />
    </div>
  );
}
