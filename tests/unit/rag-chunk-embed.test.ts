import { describe, it, expect } from "vitest";
import { LESSONS } from "@/content/lessons";
import { chunkLessons } from "@/lib/rag/chunk";
import { localEmbedder, cosine } from "@/lib/llm/embed";
import { EMBED_DIM } from "@/lib/db/schema";

describe("chunkLessons", () => {
  const chunks = chunkLessons(LESSONS);
  it("covers every step of every lesson, with 1-based step numbers", () => {
    for (const l of LESSONS) l.steps.forEach((_, i) => {
      expect(chunks.some((c) => c.slug === l.slug && c.step === i + 1)).toBe(true);
    });
  });
  it("prefixes each chunk with lesson and step titles for retrieval context", () => {
    const c = chunks.find((x) => x.slug === "what-a-roth-ira-is" && x.step === 2)!;
    expect(c.text).toContain("What a Roth IRA Is");
    expect(c.text).toContain("Tax now, not later");
  });
  it("keeps chunks under the size limit", () => {
    for (const c of chunks) expect(c.text.length).toBeLessThanOrEqual(700);
  });
  it("splits long bodies on sentence boundaries", () => {
    const long = { slug: "x", title: "X", summary: "", minutes: 1, steps: [{ title: "T", diagram: "brain" as const, body: "One sentence here. ".repeat(60).trim() }] };
    const cs = chunkLessons([long], 300);
    expect(cs.length).toBeGreaterThan(1);
    for (const c of cs) expect(c.text.trim().endsWith(".")).toBe(true);
  });
});

describe("localEmbedder", () => {
  it("is deterministic, unit length, EMBED_DIM wide", async () => {
    const [a] = await localEmbedder.embed(["automatic saving default"]);
    const [b] = await localEmbedder.embed(["automatic saving default"]);
    expect(a).toEqual(b);
    expect(a).toHaveLength(EMBED_DIM);
    expect(Math.hypot(...a)).toBeCloseTo(1, 5);
  });
  it("scores related text above unrelated text", async () => {
    const [q, rel, unrel] = await localEmbedder.embed([
      "how many months should an emergency fund cover",
      "Emergency fund runway is measured in months of essential expenses",
      "The peak-end rule says we remember the end of experiences",
    ]);
    expect(cosine(q, rel)).toBeGreaterThan(cosine(q, unrel));
  });
  it("handles empty text without NaN", async () => {
    const [e] = await localEmbedder.embed([""]);
    expect(e.every((x) => Number.isFinite(x))).toBe(true);
  });
});
