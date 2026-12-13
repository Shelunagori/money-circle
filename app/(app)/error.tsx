"use client";
import { useEffect } from "react";

/** A screen failed to load. Never shows the raw error (it can name hosts or queries); the digest links to server logs. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("screen error", error.digest ?? ""); }, [error]);
  return (
    <div className="space-y-3 rounded-2xl bg-sand-200 p-5" role="alert" data-testid="page-error">
      <p className="font-serif text-[20px] font-semibold">Something went wrong loading this screen.</p>
      <p className="text-[14px] text-forest-700">It's on our side, not yours. Check your connection and try again.</p>
      <button onClick={reset} className="pressable rounded-full bg-forest-800 px-5 py-2.5 text-[14px] text-cream-100">Try again</button>
    </div>
  );
}
