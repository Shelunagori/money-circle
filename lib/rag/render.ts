import type { Citation } from "./citations";

export type Segment = { type: "text"; text: string } | { type: "cite"; n: number };
export type ShownSource = Citation & { label: number };

/**
 * Turns an answer's [S#] markers into superscript numbers for display. Sources are renumbered
 * 1..k in order of first appearance, each listed once; unknown markers are dropped.
 */
export function toCitedSegments(text: string, citations: Citation[]) {
  const byN = new Map(citations.map((c) => [c.n, c]));
  const label = new Map<number, number>();
  const sources: ShownSource[] = [];
  const segments: Segment[] = [];
  const pushText = (t: string) => {
    if (!t) return;
    const last = segments.at(-1);
    if (last?.type === "text") last.text += t; else segments.push({ type: "text", text: t });
  };
  const re = /\s*\[\s*(s\d+(?:\s*,\s*s?\d+)*)\s*\]/gi;
  let at = 0;
  for (const m of text.matchAll(re)) {
    pushText(text.slice(at, m.index));
    at = m.index! + m[0].length;
    for (const raw of m[1].split(",")) {
      const c = byN.get(Number(raw.trim().replace(/^s/i, "")));
      if (!c) continue;
      if (!label.has(c.n)) { label.set(c.n, label.size + 1); sources.push({ ...c, label: label.get(c.n)! }); }
      const n = label.get(c.n)!;
      const last = segments.at(-1);
      if (last?.type === "cite" && last.n === n) continue; // [S1][S1] → one mark
      segments.push({ type: "cite", n });
    }
  }
  pushText(text.slice(at));
  return { segments, sources };
}
