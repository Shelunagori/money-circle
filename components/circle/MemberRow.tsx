"use client";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { nudgeAction } from "@/app/(app)/circle/actions";
import { Avatar } from "./Avatar";
import { NUDGE_LIMIT_TEXT } from "@/lib/circle/limits";

export function MemberRow({ m, isMe }: { m: { id: string; name: string; avatarColor: string; checkedIn: boolean; nudgedByMe: boolean }; isMe: boolean }) {
  const [sent, setSent] = useState(m.nudgedByMe);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5" data-testid={`member-${m.id}`}>
      <Avatar name={m.name} color={m.avatarColor} size={36} />
      <span className="flex-1 text-[14px]">{m.name}{isMe && " (you)"}</span>
      {m.checkedIn ? (
        <span className="inline-flex items-center gap-1 text-[12px] text-forest-700"><Check size={14} aria-hidden /> Checked in</span>
      ) : isMe ? (
        <span className="text-[12px] text-forest-700">Whenever you're ready</span>
      ) : sent ? (
        <span className="text-[12px] text-forest-700">Nudge sent 💛</span>
      ) : (
        <button disabled={pending} className="pressable rounded-full bg-butter-100 px-3 py-1.5 text-[12px] text-forest-900 hover:bg-butter-400"
          onClick={() => start(async () => {
            const r = await nudgeAction(m.id);
            if (r.ok) setSent(true);
            else setNote(r.reason === "enough_nudges" ? `${m.name} has already heard from the circle this week.`
              : r.reason === "daily_limit" ? NUDGE_LIMIT_TEXT : "Couldn't send that one.");
          })}>
          Send a gentle nudge
        </button>
      )}
      {note && <p className="basis-full pl-12 text-[12px] text-forest-700" role="status">{note}</p>}
    </li>
  );
}
