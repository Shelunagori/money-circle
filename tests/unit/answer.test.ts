import { describe, it, expect, beforeAll } from "vitest";
import { createTestDb } from "./helpers";
import { ingestLessons } from "@/lib/rag/ingest";
import { answerQuestion, NOT_COVERED_TEXT, ADVICE_TEXT } from "@/lib/rag/answer";
import { localEmbedder } from "@/lib/llm/embed";
import { mockChat, type ChatProvider } from "@/lib/llm/chat";
import { LESSONS } from "@/content/lessons";
import type { Db } from "@/lib/db/client";
import { IN_SCOPE, OUT_OF_SCOPE } from "../fixtures/rag-boundary";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
  await ingestLessons(db, LESSONS, localEmbedder);
});
const deps = (chat: ChatProvider = mockChat) => ({ embedder: localEmbedder, chat });

describe("answerQuestion", () => {
  it("answers in-scope questions with citations to lesson + step", async () => {
    const r = await answerQuestion(db, deps(), "What is the ostrich effect?");
    expect(r.kind).toBe("answer");
    expect(r.citations.length).toBeGreaterThan(0);
    expect(r.citations.some((c) => c.slug === "your-brain-on-money" && c.step === 2)).toBe(true);
  });

  it("retrieves the right lesson for a Roth question", async () => {
    const r = await answerQuestion(db, deps(), "How is a Roth IRA taxed?");
    expect(r.kind).toBe("answer");
    expect(r.citations[0].slug).toBe("what-a-roth-ira-is");
  });

  it("says so when the lessons don't cover it, without calling the LLM", async () => {
    let called = false;
    const spy: ChatProvider = { name: "spy", async complete() { called = true; return "x [S1]"; } };
    const r = await answerQuestion(db, deps(spy), "What is the best pizza topping in Naples?");
    expect(r.kind).toBe("not_covered");
    expect(r.text).toBe(NOT_COVERED_TEXT);
    expect(called).toBe(false);
  });

  it("redirects personal advice requests before retrieval", async () => {
    const r = await answerQuestion(db, deps(), "Should I open a Roth IRA?");
    expect(r.kind).toBe("advice");
    expect(r.text).toBe(ADVICE_TEXT);
    expect(r.related.some((x) => x.slug === "what-a-roth-ira-is")).toBe(true);
  });

  it("treats an LLM 'not in lessons' reply as not covered", async () => {
    const llm: ChatProvider = { name: "fake", async complete() { return "NOT_IN_LESSONS"; } };
    const r = await answerQuestion(db, deps(llm), "What is an emergency fund?");
    expect(r.kind).toBe("not_covered");
  });

  it("rejects an answer whose citations are all hallucinated", async () => {
    const llm: ChatProvider = { name: "fake", async complete() { return "Something confident [S9]."; } };
    const r = await answerQuestion(db, deps(llm), "What is an emergency fund?");
    expect(r.kind).toBe("not_covered");
  });

  it("rejects empty or very long questions", async () => {
    expect((await answerQuestion(db, deps(), "   ")).kind).toBe("invalid");
    expect((await answerQuestion(db, deps(), "a".repeat(600))).kind).toBe("invalid");
  });
});

describe("retrieval gate (local embedder)", () => {
  it.each(OUT_OF_SCOPE)("gates out: %s", async (q) => {
    expect((await answerQuestion(db, deps(), q)).kind).toBe("not_covered");
  });
  it.each(IN_SCOPE)("answers: %s", async (q) => {
    expect((await answerQuestion(db, deps(), q)).kind).toBe("answer");
  });
});

describe("embedder mismatch guard", () => {
  it("refuses to compare vectors from a different embedder than the stored chunks", async () => {
    const other = { name: "cloudflare", embed: localEmbedder.embed };
    await expect(answerQuestion(db, { embedder: other, chat: mockChat }, "What is an emergency fund?")).rejects.toThrow(/reseed/i);
  });
});
