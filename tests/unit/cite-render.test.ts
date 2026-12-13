import { describe, it, expect } from "vitest";
import { toCitedSegments } from "@/lib/rag/render";
import type { Citation } from "@/lib/rag/citations";

const C = (n: number, slug = "your-brain-on-money", step = n): Citation => ({ n, slug, step, lessonTitle: "Your Brain on Money", stepTitle: `Step ${step}` });

describe("toCitedSegments", () => {
  it("turns [S#] into superscript numbers, renumbered 1..k by first appearance", () => {
    const r = toCitedSegments("Avoiding bad news is common [S3]. It fades with small looks [S1].", [C(1), C(3)]);
    expect(r.segments).toEqual([
      { type: "text", text: "Avoiding bad news is common" }, { type: "cite", n: 1 },
      { type: "text", text: ". It fades with small looks" }, { type: "cite", n: 2 }, { type: "text", text: "." },
    ]);
    expect(r.sources.map((s) => s.n)).toEqual([3, 1]);
    expect(r.sources.map((s) => s.label)).toEqual([1, 2]);
  });
  it("lists each source once, even when cited repeatedly", () => {
    const r = toCitedSegments("A [S1]. B [S1]. C [S1, S2].", [C(1), C(2)]);
    expect(r.sources).toHaveLength(2);
    expect(r.segments.filter((s) => s.type === "cite").map((s) => (s as { n: number }).n)).toEqual([1, 1, 1, 2]);
  });
  it("collapses the same number repeated back to back", () => {
    const r = toCitedSegments("A [S1][S1].", [C(1)]);
    expect(r.segments.filter((s) => s.type === "cite")).toHaveLength(1);
  });
  it("leaves no raw [S#] text behind and ignores unknown sources", () => {
    const r = toCitedSegments("A [S9] b [S1].", [C(1)]);
    expect(r.segments.map((s) => (s.type === "text" ? s.text : "")).join("")).not.toMatch(/\[S/i);
    expect(r.sources).toHaveLength(1);
  });
  it("plain text with no citations is one segment", () => {
    expect(toCitedSegments("Not in the lessons.", []).segments).toEqual([{ type: "text", text: "Not in the lessons." }]);
  });
});
