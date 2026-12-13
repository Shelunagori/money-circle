import { sql } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { lessons, lessonSteps, lessonChunks } from "@/lib/db/schema";
import type { Lesson } from "@/content/lessons";
import type { Embedder } from "@/lib/llm/embed";
import { chunkLessons } from "./chunk";

/** Replace all lesson content + embeddings. Idempotent. */
export async function ingestLessons(db: Db, content: Lesson[], embedder: Embedder) {
  await db.execute(sql`TRUNCATE lesson_chunks, lesson_progress, lesson_steps RESTART IDENTITY CASCADE`);
  await db.execute(sql`UPDATE circle_posts SET lesson_id = NULL WHERE lesson_id IS NOT NULL`);
  await db.execute(sql`DELETE FROM lessons`);

  const stepIds = new Map<string, number>();
  for (const l of content) {
    const [row] = await db.insert(lessons).values({ slug: l.slug, title: l.title, summary: l.summary }).returning();
    const steps = await db.insert(lessonSteps).values(
      l.steps.map((s, i) => ({ lessonId: row.id, idx: i + 1, title: s.title, body: s.body, diagramKey: s.diagram })),
    ).returning();
    for (const s of steps) stepIds.set(`${l.slug}#${s.idx}`, s.id);
  }

  const chunks = chunkLessons(content);
  const vectors = await embedder.embed(chunks.map((c) => c.text));
  await db.insert(lessonChunks).values(
    chunks.map((c, i) => ({ lessonStepId: stepIds.get(`${c.slug}#${c.step}`)!, text: c.text, embedder: embedder.name, embedding: vectors[i] })),
  );
  return { lessons: content.length, chunks: chunks.length };
}
