"use client";
import { useState, useTransition } from "react";
import { muteAction, leaveAction } from "@/app/(app)/circle/actions";

export function CircleSettings({ muted, circleName }: { muted: { id: string; name: string }[]; circleName: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  return (
    <section className="space-y-3 border-t border-line pt-4 text-[14px]" aria-label="Circle settings">
      {muted.length > 0 && (
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">Muted</p>
          <ul className="mt-1 space-y-1">
            {muted.map((u) => (
              <li key={u.id} className="flex items-center justify-between">
                <span>{u.name}</span>
                <button className="underline" disabled={pending} onClick={() => start(async () => { await muteAction(u.id, false); })}>Unmute</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {confirm ? (
        <div className="rounded-xl bg-sand-200 p-3">
          <p>Step away from {circleName}? Your past posts stay, and you can come back any time.</p>
          <div className="mt-2 flex gap-3">
            <button className="underline" onClick={() => setConfirm(false)}>Stay</button>
            <button className="font-semibold underline" disabled={pending} onClick={() => start(() => leaveAction())}>Leave circle</button>
          </div>
        </div>
      ) : (
        <button className="text-forest-700 underline" onClick={() => setConfirm(true)}>Leave this circle</button>
      )}
    </section>
  );
}
