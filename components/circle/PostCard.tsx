"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { reactAction, muteAction, reportAction } from "@/app/(app)/circle/actions";
import type { FeedPost } from "@/lib/circle/service";
import { Avatar } from "./Avatar";
import { Sheet } from "@/components/ui/Sheet";

const KIND_LABEL = { one_small_thing: "One small thing", win: "A small win", reflection: "Reflection" } as const;
const EMOJI = ["👏", "💛", "🌱"] as const;
const EMOJI_LABEL: Record<string, string> = { "👏": "Cheer", "💛": "Love", "🌱": "Growing" };

export function PostCard({ post, ago }: { post: FeedPost; ago: string }) {
  const [menu, setMenu] = useState(false);
  const [reported, setReported] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Any failed action: nothing changed on the server, so the card stays as it was and says so.
  const run = (fn: () => Promise<unknown>, what: string, after?: () => void) => start(async () => {
    setError(null);
    try {
      const r = await fn();
      if (r && typeof r === "object" && "ok" in r && r.ok === false) throw new Error("refused");
      after?.();
    } catch { setError(`Couldn't ${what}. Check your connection and try again.`); }
  });
  const count = (e: string) => post.reactions.find((r) => r.emoji === e);

  return (
    <article className="rounded-2xl bg-cream-100 p-4" data-testid="post" aria-label={`Post by ${post.author.name}`}>
      <header className="flex items-start gap-3">
        <Avatar name={post.author.name} color={post.author.avatarColor} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px]"><span className="font-semibold">{post.author.name}</span> <span className="text-forest-700">· {ago}</span></p>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-forest-700">
            {KIND_LABEL[post.kind]}
            {post.lessonTitle && post.lessonSlug && <> · <Link href={`/learn/${post.lessonSlug}`} className="underline normal-case tracking-normal">{post.lessonTitle}</Link></>}
          </p>
        </div>
        {!post.mine && (
          <>
            <button aria-label={`More options for ${post.author.name}'s post`} aria-expanded={menu} onClick={() => { setReported(false); setMenu(true); }} className="pressable rounded-full p-1.5 hover:bg-sand-200">
              <MoreHorizontal size={18} strokeWidth={1.5} />
            </button>
            <Sheet open={menu} onClose={() => setMenu(false)} title={reported ? "Thanks for telling us" : `${post.author.name}'s post`}>
              {reported ? (
                <div className="space-y-4" role="status">
                  <p className="text-[15px] text-forest-700">It's hidden for you now. If someone else reports it too, it's hidden for the whole circle.</p>
                  <button className="pressable w-full rounded-full bg-forest-800 py-3.5 font-serif text-[16px] font-semibold text-cream-100" onClick={() => setMenu(false)}>Done</button>
                </div>
              ) : (
                <div role="menu" className="overflow-hidden rounded-2xl bg-sand-200 text-[16px]">
                  <button role="menuitem" className="pressable block w-full px-4 py-4 text-left" onClick={() => run(() => muteAction(post.author.id, true), "mute", () => setMenu(false))}>
                    Mute {post.author.name}<span className="block text-[13px] text-forest-700">You won't see their posts. They won't know.</span>
                  </button>
                  <button role="menuitem" className="pressable block w-full border-t border-line px-4 py-4 text-left" onClick={() => run(() => reportAction(post.id, "Reported from feed"), "send the report", () => setReported(true))}>
                    Report this post<span className="block text-[13px] text-forest-700">For anything unkind or unsafe.</span>
                  </button>
                </div>
              )}
              {!reported && <button className="mt-3 w-full py-3 text-[15px] underline" onClick={() => setMenu(false)}>Cancel</button>}
            </Sheet>
          </>
        )}
      </header>
      <p className="mt-2 text-[15px] leading-relaxed">{post.body}</p>
      <div className="mt-3 flex gap-2">
        {EMOJI.map((e) => {
          const c = count(e);
          return (
            <button key={e} disabled={pending} aria-pressed={!!c?.mine} aria-label={`${EMOJI_LABEL[e]}${c ? `, ${c.count}` : ""}`}
              onClick={() => run(() => reactAction(post.id, e), "send that")}
              className={`pressable rounded-full px-3 py-1.5 text-[14px] ring-1 ${c?.mine ? "bg-butter-100 ring-butter-400" : "bg-cream-50 ring-line hover:bg-sand-200"}`}>
              {e}{c ? ` ${c.count}` : ""}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-[13px] text-clay-500" role="alert">{error}</p>}
    </article>
  );
}
