"use client";
import { useActionState } from "react";
import Link from "next/link";
import { ask } from "../actions";
import { Button } from "@/components/ui";
import type { AnswerResult } from "@/lib/rag/answer";

const EXAMPLES = ["What is the ostrich effect?", "Why does automatic saving work?", "How is an emergency fund measured?", "How is a Roth IRA taxed?"];

export function AskForm({ disclaimer }: { disclaimer: string }) {
  const [res, action, pending] = useActionState<AnswerResult | null, FormData>(ask, null);
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-2">
        <label htmlFor="q" className="sr-only">Your question</label>
        <textarea id="q" name="question" rows={3} maxLength={500} placeholder="e.g. Why do people avoid checking their accounts?"
          className="w-full rounded-2xl bg-cream-100 p-3 text-[15px] ring-1 ring-line placeholder:text-forest-700/50 focus:outline-2 focus:outline-forest-700" />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <button key={e} type="submit" name="question" value={e} className="rounded-full bg-sand-300 px-3 py-1 text-[12px] text-forest-800 hover:bg-sand-200">{e}</button>
          ))}
        </div>
        <Button type="submit" disabled={pending} className="w-full">{pending ? "Looking through the lessons…" : "Ask"}</Button>
      </form>

      {res && (
        <div className="rounded-2xl bg-sand-200 p-4" data-testid="answer" data-kind={res.kind} aria-live="polite">
          <p className="text-[15px] leading-relaxed">{res.text}</p>
          {res.citations.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-2 text-[13px]">
              {res.citations.map((c) => (
                <li key={c.n}>
                  <span className="font-semibold">[S{c.n}]</span>{" "}
                  <Link className="underline" href={`/learn/${c.slug}?step=${c.step}`}>{c.lessonTitle} · Step {c.step}: {c.stepTitle}</Link>
                </li>
              ))}
            </ul>
          )}
          {res.kind === "advice" && res.related.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-2 text-[13px]">
              {res.related.map((r) => <li key={r.slug}><Link className="underline" href={`/learn/${r.slug}`}>{r.lessonTitle}</Link></li>)}
            </ul>
          )}
        </div>
      )}
      <p className="text-[12px] text-forest-700/80">{disclaimer}</p>
    </div>
  );
}
