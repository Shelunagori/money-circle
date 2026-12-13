"use client";
import { useEffect, useReducer, useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { Lesson } from "@/content/lessons";
import { AUTOPLAY_MS, initPlayer, playerReducer } from "@/lib/learn/player";
import { trackLesson } from "@/app/(app)/learn/actions";
import { Diagram } from "./Diagram";
import { ProgressBar, Button } from "@/components/ui";

export function Player({ lesson, startStep = 1 }: { lesson: Lesson; startStep?: number }) {
  const [s, dispatch] = useReducer(playerReducer, initPlayer(lesson.steps.length), (st) => playerReducer(st, { type: "goto", step: startStep }));
  const step = lesson.steps[s.step - 1];
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) { started.current = true; trackLesson("lesson_started", lesson.slug, s.step); }
    trackLesson("lesson_step_viewed", lesson.slug, s.step);
    if (s.step === s.total) trackLesson("lesson_completed", lesson.slug, s.step);
  }, [s.step, s.total, lesson.slug]);

  useEffect(() => {
    if (!s.playing) return;
    const t = setTimeout(() => dispatch({ type: "tick" }), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [s.playing, s.step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") dispatch({ type: "next" });
      if (e.key === "ArrowLeft") dispatch({ type: "prev" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/learn" aria-label="Back to library" className="flex h-8 w-8 items-center justify-center rounded-full bg-sand-200"><ChevronLeft size={18} strokeWidth={1.5} /></Link>
        <div className="flex-1"><ProgressBar value={s.step} max={s.total} label="Lesson progress" /></div>
        <span className="text-[13px] tabular-nums text-forest-700" data-testid="step-counter" aria-live="polite">{s.step} / {s.total}</span>
      </div>

      <div className={s.playing ? "" : "paused"} key={s.step}>
        <Diagram kind={step.diagram} label={step.title} />
      </div>

      <div className="min-h-44">
        <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-forest-700">{lesson.title}</p>
        <h2 className="mt-1 font-serif text-[22px] font-bold leading-tight" data-testid="step-title">{step.title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed">{step.body}</p>
      </div>

      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => dispatch({ type: "prev" })} disabled={s.step === 1} aria-label="Previous step"><ChevronLeft size={18} /></Button>
        <Button variant="dark" onClick={() => dispatch({ type: "toggle" })} aria-label={s.playing ? "Pause" : "Play"} data-testid="play-toggle">
          {s.playing ? <Pause size={18} /> : <Play size={18} />} {s.playing ? "Pause" : "Play"}
        </Button>
        <Button variant="ghost" onClick={() => dispatch({ type: "next" })} disabled={s.step === s.total} aria-label="Next step"><ChevronRight size={18} /></Button>
      </div>

      {s.step === s.total && (
        <div className="rounded-2xl bg-butter-100 p-4 text-[14px]">
          <p className="font-serif text-[16px] font-semibold">Nice, you finished this one.</p>
          <p className="mt-1">Got a question about it? <Link className="underline" href="/learn/ask">Ask the library</Link>.</p>
          <p className="mt-1">Or <Link className="underline" href={`/circle?share=lesson:${lesson.slug}`}>share a reflection with your circle</Link>.</p>
        </div>
      )}
    </div>
  );
}
