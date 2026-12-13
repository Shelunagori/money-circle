import { describe, it, expect, beforeAll } from "vitest";
import { existsSync } from "node:fs";
import { createTestDb } from "./helpers";
import { ingestLessons } from "@/lib/rag/ingest";
import { retrieve } from "@/lib/rag/retrieve";
import { cloudflareEmbedder } from "@/lib/llm/embed";
import { minScoreFor } from "@/lib/rag/answer";
import { LESSONS } from "@/content/lessons";
import { IN_SCOPE, OUT_OF_SCOPE } from "../fixtures/rag-boundary";
import type { Db } from "@/lib/db/client";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const hasCf = !!(process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN);

// Live network test: runs only when Cloudflare credentials are configured.
describe.runIf(hasCf)("retrieval gate (cloudflare bge-m3)", () => {
  let db: Db;
  beforeAll(async () => { db = await createTestDb(); await ingestLessons(db, LESSONS, cloudflareEmbedder); }, 120_000);
  const cut = () => minScoreFor("cloudflare");
  it.each(IN_SCOPE)("passes: %s", async (q) => expect((await retrieve(db, cloudflareEmbedder, q, 1))[0].score).toBeGreaterThanOrEqual(cut()));
  it.each(OUT_OF_SCOPE)("gates out: %s", async (q) => expect((await retrieve(db, cloudflareEmbedder, q, 1))[0].score).toBeLessThan(cut()));
});
