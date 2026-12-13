import { and, cosineDistance, desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { lessons, lessonSteps, lessonChunks } from "@/lib/db/schema";
import type { Embedder } from "@/lib/llm/embed";

export interface Retrieved { slug: string; step: number; lessonTitle: string; stepTitle: string; text: string; score: number }

export async function retrieve(db: Db, embedder: Embedder, question: string, k = 4): Promise<Retrieved[]> {
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(lessonChunks).where(eq(lessonChunks.embedder, embedder.name));
  if (Number(n) === 0) {
    throw new Error(`No lesson chunks embedded with "${embedder.name}". Reseed with the same EMBED_PROVIDER as the app (npm run db:seed).`);
  }
  const [q] = await embedder.embed([question]);
  const score = sql<number>`1 - (${cosineDistance(lessonChunks.embedding, q)})`;
  const rows = await db
    .select({ slug: lessons.slug, step: lessonSteps.idx, lessonTitle: lessons.title, stepTitle: lessonSteps.title, text: lessonChunks.text, score })
    .from(lessonChunks)
    .innerJoin(lessonSteps, eq(lessonSteps.id, lessonChunks.lessonStepId))
    .innerJoin(lessons, eq(lessons.id, lessonSteps.lessonId))
    .where(and(eq(lessonChunks.embedder, embedder.name)))
    .orderBy(desc(score))
    .limit(k);
  return rows.map((r) => ({ ...r, score: Number(r.score) }));
}
