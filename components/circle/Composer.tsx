"use client";
import { useRef, useState, useTransition } from "react";
import { ShieldCheck } from "lucide-react";
import { postAction } from "@/app/(app)/circle/actions";
import type { MoneyMention } from "@/lib/circle/amounts";
import { Button } from "@/components/ui";

const KINDS = [
  { id: "one_small_thing", label: "One small thing", hint: "What's the one thing you're doing this week?" },
  { id: "win", label: "A small win", hint: "Something that went well, however tiny." },
  { id: "reflection", label: "Reflection", hint: "What stuck with you?" },
] as const;

export function Composer({ lessonSlug, lessonTitle, initialKind }: { lessonSlug?: string; lessonTitle?: string; initialKind?: (typeof KINDS)[number]["id"] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>(initialKind ?? (lessonSlug ? "reflection" : "one_small_thing"));
  const [body, setBody] = useState("");
  const [warning, setWarning] = useState<MoneyMention[] | null>(null);
  const [warned, setWarned] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLTextAreaElement>(null);

  const submit = (confirmed = false) => start(async () => {
    setMsg(null); setFailed(false);
    let r: Awaited<ReturnType<typeof postAction>>;
    try { r = await postAction({ kind, body, lessonSlug: kind === "reflection" ? lessonSlug : undefined, confirmed, warned }); }
    catch { setFailed(true); return; } // keep the draft; nothing was posted
    if (r.status === "needs_confirm") { setWarning(r.mentions); setWarned(true); return; }
    if (r.status === "invalid") { setMsg(r.reason); return; }
    setBody(""); setWarning(null); setWarned(false); setMsg("Shared with your circle.");
  });

  const hint = KINDS.find((k) => k.id === kind)!.hint;
  return (
    <div className="space-y-3 rounded-2xl bg-sand-200 p-4" data-testid="composer">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="What are you sharing?">
        {KINDS.map((k) => (
          <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)}
            className={`rounded-full px-3 py-1 text-[13px] ${kind === k.id ? "bg-forest-800 text-cream-100" : "bg-cream-50 text-forest-800"}`}>
            {k.label}
          </button>
        ))}
      </div>
      {kind === "reflection" && lessonTitle && <p className="text-[12px] text-forest-700">On the lesson “{lessonTitle}”</p>}
      <label htmlFor="post-body" className="sr-only">Your post</label>
      <textarea id="post-body" ref={box} value={body} onChange={(e) => { setBody(e.target.value); setMsg(null); }} rows={3} maxLength={280} placeholder={hint}
        className="w-full rounded-xl bg-white p-3 text-[15px] ring-1 ring-line placeholder:text-forest-700/50 focus:outline-2 focus:outline-forest-700" />

      {warning ? (
        <div role="alertdialog" aria-labelledby="amt-title" className="space-y-2 rounded-xl bg-butter-100 p-3 ring-1 ring-butter-400" data-testid="amount-warning">
          <p id="amt-title" className="flex items-center gap-2 font-serif text-[15px] font-semibold"><ShieldCheck size={18} strokeWidth={1.5} aria-hidden /> Just checking before you share</p>
          <p className="text-[13px] leading-snug">
            Your post mentions {warning.map((m) => <mark key={m.text} className="rounded bg-butter-400/60 px-1">{m.text}</mark>).reduce<React.ReactNode[]>((a, el, i) => (i ? [...a, ", ", el] : [el]), [])}.
            Circles usually share feelings and progress rather than numbers, so everyone feels comfortable. It's completely your call.
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1 py-2 text-[14px]" onClick={() => { setWarning(null); box.current?.focus(); }}>Edit my post</Button>
            <Button variant="dark" className="flex-1 py-2 text-[14px]" disabled={pending} onClick={() => submit(true)}>Share as is</Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-forest-700">{body.length}/280 · feelings and progress, not amounts</span>
          <Button className="py-2" disabled={pending || !body.trim()} onClick={() => submit(false)}>{pending ? "Sharing…" : "Share"}</Button>
        </div>
      )}
      {failed && <p className="text-[13px] text-clay-500" role="alert">Couldn't share that. Check your connection and try again; your words are still here.</p>}
      {msg && <p className="text-[13px] text-forest-700" role="status">{msg}</p>}
    </div>
  );
}
