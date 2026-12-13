"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { reactAction, muteAction, reportAction } from "@/app/(app)/circle/actions";
import type { FeedPost } from "@/lib/circle/service";
import { Avatar } from "./Avatar";

const KIND_LABEL = { one_small_thing: "One small thing", win: "A small win", reflection: "Reflection" } as const;
const EMOJI = ["👏", "💛", "🌱"] as const;
const EMOJI_LABEL: Record<string, string> = { "👏": "Cheer", "💛": "Love", "🌱": "Growing" };

export function PostCard({ post, ago }: { post: FeedPost; ago: string }) {
  const [menu, setMenu] = useState(false);
  const [pending, start] = useTransition();
  const count = (e: string) => post.reactions.find((r) => r.emoji === e);

  return (
    <article className="rounded-2xl bg-cream-100 p-4" data-testid="post" aria-label={`Post by ${post.author.name}`}>
      <header className="flex items-start gap-3">
        <Avatar name={post.author.name} color={post.author.avatarColor} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px]"><span className="font-semibold">{post.author.name}</span> <span className="text-forest-700/70">· {ago}</span></p>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-forest-700">
            {KIND_LABEL[post.kind]}
            {post.lessonTitle && post.lessonSlug && <> · <Link href={`/learn/${post.lessonSlug}`} className="underline normal-case tracking-normal">{post.lessonTitle}</Link></>}
          </p>
        </div>
        {!post.mine && (
          <div className="relative">
            <button aria-label={`More options for ${post.author.name}'s post`} aria-expanded={menu} onClick={() => setMenu(!menu)} className="rounded-full p-1 hover:bg-sand-200">
              <MoreHorizontal size={18} strokeWidth={1.5} />
            </button>
            {menu && (
              <div role="menu" className="absolute right-0 z-10 mt-1 w-48 overflow-hidden rounded-xl bg-cream-50 text-[14px] shadow-lg ring-1 ring-line">
                <button role="menuitem" className="block w-full px-3 py-2 text-left hover:bg-sand-200" onClick={() => start(() => muteAction(post.author.id, true))}>Mute {post.author.name}</button>
                <button role="menuitem" className="block w-full px-3 py-2 text-left hover:bg-sand-200" onClick={() => start(() => reportAction(post.id, "Reported from feed"))}>Report this post</button>
              </div>
            )}
          </div>
        )}
      </header>
      <p className="mt-2 text-[15px] leading-relaxed">{post.body}</p>
      <div className="mt-3 flex gap-2">
        {EMOJI.map((e) => {
          const c = count(e);
          return (
            <button key={e} disabled={pending} aria-pressed={!!c?.mine} aria-label={`${EMOJI_LABEL[e]}${c ? `, ${c.count}` : ""}`}
              onClick={() => start(() => reactAction(post.id, e))}
              className={`rounded-full px-2.5 py-1 text-[13px] ring-1 transition ${c?.mine ? "bg-butter-100 ring-butter-400" : "bg-cream-50 ring-line hover:bg-sand-200"}`}>
              {e}{c ? ` ${c.count}` : ""}
            </button>
          );
        })}
      </div>
    </article>
  );
}
