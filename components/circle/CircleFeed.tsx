import Link from "next/link";
import { timeAgo } from "@/lib/time";
import type { FeedPost } from "@/lib/circle/service";
import { PostCard } from "./PostCard";

/** The circle's posts, or a short, warm explanation of what goes here when nobody has shared yet. */
export function CircleFeed({ posts, now }: { posts: FeedPost[]; now: Date }) {
  return (
    <section aria-label="Circle feed" className="space-y-3">
      {posts.length === 0 ? (
        <div className="space-y-2 rounded-2xl bg-sand-200 p-4 text-center" data-testid="feed-empty">
          <p className="font-serif text-[18px] font-semibold">Nothing shared yet</p>
          <p className="text-[14px] text-forest-700">This is where your circle shares feelings and progress: one small thing for the week, a win, or something a lesson made you think about. Amounts stay off by default.</p>
          <Link href="/circle?share=ritual" className="pressable inline-block rounded-full bg-forest-800 px-4 py-2 text-[14px] text-cream-100">Share one small thing</Link>
        </div>
      ) : posts.map((p) => <PostCard key={p.id} post={p} ago={timeAgo(p.at, now)} />)}
    </section>
  );
}
