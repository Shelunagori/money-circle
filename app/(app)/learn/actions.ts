"use server";
import { getDb } from "@/lib/db/client";
import { logEvent } from "@/lib/events";
import { getCurrentUser } from "@/lib/demo-user";
import { getLesson } from "@/content/lessons";
import { answerQuestion, type AnswerResult } from "@/lib/rag/answer";
import { getEmbedder } from "@/lib/llm/embed";
import { getChat } from "@/lib/llm/chat";

type LessonEvent = "lesson_started" | "lesson_step_viewed" | "lesson_completed";

export async function trackLesson(name: LessonEvent, slug: string, step: number) {
  if (!getLesson(slug)) return;
  const me = await getCurrentUser();
  await logEvent(await getDb(), { userId: me.id, name, props: { slug, step } });
}

export async function ask(_prev: AnswerResult | null, form: FormData): Promise<AnswerResult> {
  // Example chips submit their own value after the textarea; prefer the last non-empty one.
  const question = form.getAll("question").map(String).filter((q) => q.trim()).at(-1) ?? "";
  const db = await getDb();
  let result: AnswerResult;
  try {
    result = await answerQuestion(db, { embedder: getEmbedder(), chat: getChat() }, question);
  } catch (e) {
    console.error("ask failed", e);
    result = { kind: "not_covered", text: "Something went wrong on our side. Please try again in a moment.", citations: [], related: [] };
  }
  const me = await getCurrentUser();
  await logEvent(db, { userId: me.id, name: "question_asked", props: { outcome: result.kind, citations: result.citations.length } });
  return result;
}
