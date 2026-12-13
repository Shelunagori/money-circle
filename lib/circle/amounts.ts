/**
 * Circle safety: by default people share feelings and progress, not amounts.
 * Anything that looks like a money figure or a pay/worth keyword triggers a gentle warn-and-confirm.
 * False negatives are acceptable (it's a nudge, not a filter); false positives should be rare.
 */
export interface MoneyMention { text: string; kind: "amount" | "keyword"; index: number }

const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const PATTERNS: Array<[RegExp, MoneyMention["kind"]]> = [
  [new RegExp(String.raw`[$£€]\s?(?:${NUM})(?:\s?[kKmM]\b)?`, "g"), "amount"],
  [new RegExp(String.raw`\b(?:usd|gbp|eur)\s?(?:${NUM})`, "gi"), "amount"],
  [new RegExp(String.raw`\b(?:${NUM})\s?(?:dollars?|bucks|usd|pounds?|euros?|grand)\b`, "gi"), "amount"],
  // "5k" / "1.5k", but not race distances ("5k run", "a 5k this morning" is handled by the lookahead + "ran a")
  [new RegExp(String.raw`(?<!\bran an? )(?<!\b(?:a|the) )\b\d+(?:\.\d+)?[kK]\b(?!\s*(?:run|race|walk|steps))`, "g"), "amount"],
  [/\b(?:salary|salaries|pay\s?check|paycheque|income|net\s+worth|my\s+raise|bonus)\b/gi, "keyword"],
];

export function detectMoneyMentions(text: string): MoneyMention[] {
  const found: MoneyMention[] = [];
  for (const [re, kind] of PATTERNS) {
    for (const m of text.matchAll(re)) {
      const start = m.index ?? 0, end = start + m[0].length;
      if (found.some((f) => start < f.index + f.text.length && end > f.index)) continue; // overlapping
      found.push({ text: m[0], kind, index: start });
    }
  }
  const seen = new Set<string>();
  return found
    .sort((a, b) => a.index - b.index)
    .filter((m) => { const k = m.text.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
