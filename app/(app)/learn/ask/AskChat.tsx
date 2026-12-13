"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { askOne } from "../actions";
import { toCitedSegments, formatRange } from "@/lib/rag/render";
import type { AnswerResult } from "@/lib/rag/answer";

const EXAMPLES = ["What is the ostrich effect?", "Why does automatic saving work?", "How is an emergency fund measured?", "How is a Roth IRA taxed?"];
type Msg = { id: number; role: "user"; text: string } | { id: number; role: "bot"; res: AnswerResult } | { id: number; role: "error"; question: string };

function Answer({ res, disclaimer }: { res: AnswerResult; disclaimer: string }) {
  const { segments, groups } = toCitedSegments(res.text, res.citations);
  return (
    <div className="max-w-[85%] space-y-2 rounded-[20px] rounded-bl-md bg-sand-200 px-4 py-3" data-testid="answer" data-kind={res.kind}>
      <p className="text-[15px] leading-relaxed">
        {segments.map((s, i) => s.type === "text" ? <span key={i}>{s.text}</span>
          : <sup key={i} className="ml-0.5 text-[10px] font-semibold text-forest-700" aria-label={`${s.ns.length > 1 ? "sources" : "source"} ${formatRange(s.ns)}`}>{formatRange(s.ns).replace(", ", ",")}</sup>)}
      </p>
      {groups.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Sources">
          {groups.map((g) => (
            <li key={g.slug} className="min-w-0 max-w-full">
              <Link href={g.href} aria-label={`${g.lessonTitle} · ${g.steps}`}
                className="pressable inline-block max-w-full whitespace-normal break-words rounded-2xl bg-cream-50 px-2.5 py-1 text-left text-[12px] leading-snug ring-1 ring-line">
                {g.lessonTitle} · {g.steps}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {res.kind === "advice" && res.related.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Related lessons">
          {res.related.map((r) => (
            <li key={r.slug}><Link href={`/learn/${r.slug}`} className="pressable inline-block rounded-full bg-cream-50 px-2.5 py-1 text-[12px] ring-1 ring-line">{r.lessonTitle}</Link></li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-forest-700">{disclaimer.split(".")[0]}.</p>
    </div>
  );
}

export function AskChat({ disclaimer }: { disclaimer: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs.length, pending]);

  const send = (q: string) => {
    const question = q.trim();
    if (!question || pending) return;
    setDraft("");
    setMsgs((m) => [...m, { id: nextId.current++, role: "user", text: question }]);
    ask(question);
  };
  // Network or server failure: say so plainly (not "not covered") and offer the same question again.
  const ask = (question: string) => start(async () => {
    try {
      const res = await askOne(question);
      setMsgs((m) => [...m, { id: nextId.current++, role: "bot", res }]);
    } catch {
      setMsgs((m) => [...m, { id: nextId.current++, role: "error", question }]);
    }
  });
  const retry = (id: number, question: string) => {
    if (pending) return;
    setMsgs((m) => m.filter((x) => x.id !== id));
    ask(question);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 space-y-3 pb-4" role="log" aria-live="polite" aria-label="Conversation">
        {msgs.length === 0 && (
          <div className="max-w-[85%] rounded-[20px] rounded-bl-md bg-sand-200 px-4 py-3 text-[15px]">
            Ask me anything from the lessons. I'll show where each answer comes from, and say so if it isn't covered.
          </div>
        )}
        {msgs.map((m) => m.role === "user" ? (
          <div key={m.id} className="flex justify-end">
            <p className="max-w-[80%] whitespace-pre-wrap rounded-[20px] rounded-br-md bg-forest-800 px-4 py-2.5 text-[15px] text-cream-50" data-testid="question">{m.text}</p>
          </div>
        ) : m.role === "error" ? (
          <div key={m.id} role="alert" data-testid="answer" data-kind="error" className="max-w-[85%] space-y-2 rounded-[20px] rounded-bl-md bg-butter-100 px-4 py-3 text-[14px]">
            <p>Sorry, I couldn't reach the lessons just now. Check your connection and try again.</p>
            <button type="button" disabled={pending} onClick={() => retry(m.id, m.question)} className="pressable rounded-full bg-forest-800 px-3 py-1.5 text-[13px] text-cream-100">Try again</button>
          </div>
        ) : m.res.kind === "limited" ? (
          <p key={m.id} role="status" data-testid="answer" data-kind="limited" className="mx-auto max-w-[90%] rounded-2xl bg-butter-100 px-4 py-2.5 text-center text-[13px]">{m.res.text}</p>
        ) : (
          <div key={m.id} className="flex"><Answer res={m.res} disclaimer={disclaimer} /></div>
        ))}
        {pending && (
          <div className="flex" role="status" aria-label="Looking through the lessons" data-testid="typing">
            <span className="flex gap-1 rounded-[20px] rounded-bl-md bg-sand-200 px-4 py-3.5">
              {[0, 1, 2].map((i) => <span key={i} className="typing-dot size-2 rounded-full bg-forest-700" style={{ animationDelay: `${i * 160}ms` }} />)}
            </span>
          </div>
        )}
        <div ref={end} />
      </div>

      {/* Pinned to the bottom of the scroll area, just above the tab bar. */}
      <div className="sticky -bottom-5 -mx-5 -mb-5 space-y-2 border-t border-line bg-cream-50/95 px-5 pb-3 pt-2 backdrop-blur">
        {msgs.length === 0 && (
          <div className="rail flex gap-2 overflow-x-auto" aria-label="Suggestions">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" onClick={() => send(e)} className="pressable shrink-0 rounded-full bg-sand-200 px-3 py-1.5 text-[13px]">{e}</button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex items-end gap-2">
          <label htmlFor="q" className="sr-only">Your question</label>
          <textarea id="q" value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={500} placeholder="Ask about the lessons…"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } }}
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-[22px] bg-white px-4 py-2.5 text-[15px] ring-1 ring-line placeholder:text-forest-700/60 focus:outline-2 focus:outline-forest-700" />
          <button type="submit" aria-label="Ask" disabled={pending || !draft.trim()}
            className="pressable flex size-11 shrink-0 items-center justify-center rounded-full bg-forest-800 text-cream-50 disabled:opacity-40"><ArrowUp size={20} /></button>
        </form>
        <p className="text-center text-[11px] text-forest-700">Each question is answered on its own. {disclaimer.split(".")[0]}.</p>
      </div>
    </div>
  );
}
