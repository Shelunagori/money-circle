"use client";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";

import { INTRO_COOKIE } from "@/lib/intro";

/** Shown once per browser: what this demo is, in three lines. Remembered in a cookie for a year. */
export function IntroSheet({ show }: { show: boolean }) {
  const [open, setOpen] = useState(show);
  const close = () => {
    document.cookie = `${INTRO_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setOpen(false);
  };
  return (
    <Sheet open={open} onClose={close} title="Welcome to Money Circle">
      <div className="space-y-3">
        <p className="font-serif text-[22px] font-semibold leading-tight">Welcome to Money Circle</p>
        <ul className="space-y-2 text-[15px] leading-snug">
          <li>Everyone here is a synthetic person with about eight weeks of made-up history.</li>
          <li>Switch between the five people in one circle with the letters at the top.</li>
          <li>No real money, bank or account is involved. Tap around freely.</li>
        </ul>
        <button onClick={close} className="pressable w-full rounded-full bg-forest-800 py-3.5 text-[16px] text-cream-100">Got it</button>
      </div>
    </Sheet>
  );
}
