import { describe, it, expect } from "vitest";
import { toCitedSegments, formatRange } from "@/lib/rag/render";
import type { Citation } from "@/lib/rag/citations";

const C = (n: number, slug = "your-brain-on-money", step = n): Citation => ({ n, slug, step, lessonTitle: "Your Brain on Money", stepTitle: `Step ${step}` });

describe("toCitedSegments", () => {
  it("turns [S#] into superscript numbers, renumbered 1..k by first appearance", () => {
    const r = toCitedSegments("Avoiding bad news is common [S3]. It fades with small looks [S1].", [C(1), C(3)]);
    expect(r.segments).toEqual([
      { type: "text", text: "Avoiding bad news is common" }, { type: "cite", ns: [1] },
      { type: "text", text: ". It fades with small looks" }, { type: "cite", ns: [2] }, { type: "text", text: "." },
    ]);
    expect(r.groups.flatMap((g) => g.sources).map((s) => s.n)).toEqual([3, 1]);
    expect(r.groups.flatMap((g) => g.sources).map((s) => s.label)).toEqual([1, 2]);
  });
  it("lists each source once, even when cited repeatedly", () => {
    const r = toCitedSegments("A [S1]. B [S1]. C [S1, S2].", [C(1), C(2)]);
    expect(r.groups.flatMap((g) => g.labels)).toHaveLength(2);
    expect(r.segments.filter((s) => s.type === "cite").map((s) => (s as { ns: number[] }).ns)).toEqual([[1], [1], [1, 2]]);
  });
  it("collapses the same number repeated back to back", () => {
    const r = toCitedSegments("A [S1][S1].", [C(1)]);
    expect(r.segments.filter((s) => s.type === "cite")).toHaveLength(1);
  });
  it("leaves no raw [S#] text behind and ignores unknown sources", () => {
    const r = toCitedSegments("A [S9] b [S1].", [C(1)]);
    expect(r.segments.map((s) => (s.type === "text" ? s.text : "")).join("")).not.toMatch(/\[S/i);
    expect(r.groups).toHaveLength(1);
  });
  it("plain text with no citations is one segment", () => {
    expect(toCitedSegments("Not in the lessons.", []).segments).toEqual([{ type: "text", text: "Not in the lessons." }]);
  });

  it("collapses adjacent markers into one sorted range: 'now [S4] [S3] [S2]' → one mark '2–4'", () => {
    const r = toCitedSegments("Start [S1]. It works now [S4] [S3] [S2].", [C(1), C(2), C(3), C(4)]);
    const cites = r.segments.filter((s) => s.type === "cite") as { ns: number[] }[];
    expect(cites.map((c) => c.ns)).toEqual([[1], [2, 3, 4]]);
    expect(formatRange([4, 2, 3])).toBe("2–4");
    expect(formatRange([1, 3, 4])).toBe("1, 3–4");
    expect(formatRange([2])).toBe("2");
  });
  it("groups source chips by lesson with a step range", () => {
    const W = (n: number, step: number): Citation => ({ n, slug: "why-automatic-saving-works", step, lessonTitle: "Why Automatic Saving Works", stepTitle: `Step ${step}` });
    const r = toCitedSegments("A [S1][S2][S3]. B [S4].", [W(1, 1), W(2, 2), W(3, 3), C(4, "your-brain-on-money", 2)]);
    expect(r.groups.map((g) => ({ title: g.lessonTitle, steps: g.steps, labels: g.labels, href: g.href }))).toEqual([
      { title: "Why Automatic Saving Works", steps: "steps 1–3", labels: [1, 2, 3], href: "/learn/why-automatic-saving-works?step=1" },
      { title: "Your Brain on Money", steps: "step 2", labels: [4], href: "/learn/your-brain-on-money?step=2" },
    ]);
  });
});

