import { describe, it, expect } from "vitest";
import { parseCitations, type Source } from "@/lib/rag/citations";

const sources: Source[] = [
  { n: 1, slug: "emergency-fund-basics", step: 2, lessonTitle: "Emergency Fund Basics", stepTitle: "Measuring it in months", text: "..." },
  { n: 2, slug: "what-a-roth-ira-is", step: 2, lessonTitle: "What a Roth IRA Is", stepTitle: "Tax now, not later", text: "..." },
];

describe("parseCitations", () => {
  it("maps [S#] markers to lesson + step, deduped in order", () => {
    const r = parseCitations("Runway is months [S1]. Roth is taxed now [S2][S1].", sources);
    expect(r.citations.map((c) => [c.slug, c.step])).toEqual([["emergency-fund-basics", 2], ["what-a-roth-ira-is", 2]]);
    expect(r.invalid).toEqual([]);
  });
  it("drops citations to sources that were not retrieved", () => {
    const r = parseCitations("Made up [S7]. Real [S1].", sources);
    expect(r.citations).toHaveLength(1);
    expect(r.invalid).toEqual([7]);
    expect(r.text).not.toContain("[S7]");
  });
  it("accepts loose formats like [S1, S2] and [s2]", () => {
    const r = parseCitations("Both [S1, S2]. Lower [s2].", sources);
    expect(r.citations.map((c) => c.n)).toEqual([1, 2]);
  });
  it("returns no citations for uncited text", () => {
    expect(parseCitations("No markers here.", sources).citations).toEqual([]);
  });
});
