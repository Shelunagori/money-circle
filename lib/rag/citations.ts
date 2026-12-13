export interface Source { n: number; slug: string; step: number; lessonTitle: string; stepTitle: string; text: string }
export type Citation = Omit<Source, "text">;

/**
 * Parse [S#] markers. Only sources that were actually retrieved count;
 * anything else is reported in `invalid` and stripped from the text.
 */
export function parseCitations(text: string, sources: Source[]) {
  const byN = new Map(sources.map((s) => [s.n, s]));
  const seen = new Set<number>();
  const invalid: number[] = [];
  const citations: Citation[] = [];
  const cleaned = text.replace(/\[\s*(s\d+(?:\s*,\s*s?\d+)*)\s*\]/gi, (_, inner: string) => {
    const nums = inner.split(",").map((x) => Number(x.trim().replace(/^s/i, "")));
    const kept = nums.filter((n) => {
      const src = byN.get(n);
      if (!src) { if (!invalid.includes(n)) invalid.push(n); return false; }
      if (!seen.has(n)) {
        seen.add(n);
        const { text: _t, ...c } = src;
        citations.push(c);
      }
      return true;
    });
    return kept.length ? `[${kept.map((n) => `S${n}`).join(", ")}]` : "";
  });
  return { text: cleaned.replace(/\s+([.,])/g, "$1").trim(), citations, invalid };
}
