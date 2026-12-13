import type { Citation } from "./citations";

export type Segment = { type: "text"; text: string } | { type: "cite"; ns: number[] };
export type ShownSource = Citation & { label: number };
export type SourceGroup = { slug: string; lessonTitle: string; labels: number[]; steps: string; href: string; sources: ShownSource[] };

/** [4, 2, 3] → "2–4"; [1, 3, 4] → "1, 3–4". */
export function formatRange(nums: number[]) {
  const xs = [...new Set(nums)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < xs.length; ) {
    let j = i;
    while (j + 1 < xs.length && xs[j + 1] === xs[j] + 1) j++;
    parts.push(j > i ? `${xs[i]}–${xs[j]}` : `${xs[i]}`);
    i = j + 1;
  }
  return parts.join(", ");
}

/**
 * Turns an answer's [S#] markers into superscript marks for display. Sources are renumbered
 * 1..k in order of first appearance; markers with nothing but space between them become one
 * mark ("2–4"); unknown markers are dropped. Sources are grouped by lesson for the chips.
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
      if (last?.type === "cite") { if (!last.ns.includes(n)) { last.ns.push(n); last.ns.sort((a, b) => a - b); } }
      else segments.push({ type: "cite", ns: [n] });
    }
  }
  pushText(text.slice(at));

  const groups: SourceGroup[] = [];
  for (const src of sources) {
    let g = groups.find((x) => x.slug === src.slug);
    if (!g) groups.push((g = { slug: src.slug, lessonTitle: src.lessonTitle, labels: [], steps: "", href: "", sources: [] }));
    g.sources.push(src);
    g.labels.push(src.label);
  }
  for (const g of groups) {
    const steps = g.sources.map((x) => x.step);
    g.steps = `${new Set(steps).size > 1 ? "steps" : "step"} ${formatRange(steps)}`;
    g.href = `/learn/${g.slug}?step=${Math.min(...steps)}`;
  }
  return { segments, groups };
}
