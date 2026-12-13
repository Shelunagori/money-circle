"use server";
import { cookies } from "next/headers";
import { ASK_COOKIE, ASK_LIMIT_TEXT, checkAskQuota } from "@/lib/rag/quota";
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
  return askOne(form.getAll("question").map(String).filter((q) => q.trim()).at(-1) ?? "");
}

/** One question, answered on its own: no earlier turns are sent to the model. */
export async function askOne(question: string): Promise<AnswerResult> {
  const db = await getDb();
  const me = await getCurrentUser();
  const jar = await cookies();
  let client = jar.get(ASK_COOKIE)?.value;
  if (!client || !/^[0-9a-f-]{36}$/.test(client)) {
    client = crypto.randomUUID();
    jar.set(ASK_COOKIE, client, { path: "/", sameSite: "lax", httpOnly: true, maxAge: 60 * 60 * 24 * 30 });
  }
  const quota = await checkAskQuota(db, client);
  if (!quota.allowed) {
    await logEvent(db, { userId: me.id, name: "question_asked", props: { outcome: "limited", client } });
    return { kind: "limited", text: ASK_LIMIT_TEXT, citations: [], related: [] };
  }
  let result: AnswerResult;
  try {
    result = await answerQuestion(db, { embedder: getEmbedder(), chat: getChat() }, question);
  } catch (e) {
    console.error("ask failed", e);
    result = { kind: "not_covered", text: "Something went wrong on our side. Please try again in a moment.", citations: [], related: [] };
  }
  await logEvent(db, { userId: me.id, name: "question_asked", props: { outcome: result.kind, citations: result.citations.length, client } });
  return result;
}
