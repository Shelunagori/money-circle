/**
 * Measure retrieval scores for the active EMBED_PROVIDER and suggest a cutoff.
 *   npx tsx --env-file=.env.local scripts/calibrate-rag.ts
 * In-memory DB only; does not touch .pglite or Supabase.
 */
import { createTestDb } from "@/lib/db/client";
import { ingestLessons } from "@/lib/rag/ingest";
import { retrieve } from "@/lib/rag/retrieve";
import { getEmbedder } from "@/lib/llm/embed";
import { LESSONS } from "@/content/lessons";
import { IN_SCOPE, OUT_OF_SCOPE } from "@/tests/fixtures/rag-boundary";

const embedder = getEmbedder();
const db = await createTestDb();
await ingestLessons(db, LESSONS, embedder);
const top = async (q: string) => (await retrieve(db, embedder, q, 1))[0];

const rows: Array<[string, number, string, string]> = [];
for (const q of IN_SCOPE) { const h = await top(q); rows.push(["in ", h.score, `${h.slug}#${h.step}`, q]); }
for (const q of OUT_OF_SCOPE) { const h = await top(q); rows.push(["out", h.score, `${h.slug}#${h.step}`, q]); }
for (const [k, s, where, q] of rows) console.log(k, s.toFixed(3), where.padEnd(32), q);

const minIn = Math.min(...rows.filter((r) => r[0] === "in ").map((r) => r[1]));
const maxOut = Math.max(...rows.filter((r) => r[0] === "out").map((r) => r[1]));
console.log(`\nembedder=${embedder.name}  lowest in-scope=${minIn.toFixed(3)}  highest out-of-scope=${maxOut.toFixed(3)}`);
console.log(minIn > maxOut ? `suggested cutoff (midpoint): ${((minIn + maxOut) / 2).toFixed(2)}` : "OVERLAP: no clean cutoff; the LLM's NOT_IN_LESSONS check has to carry the borderline cases");
process.exit(0);
