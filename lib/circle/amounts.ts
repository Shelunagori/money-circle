/**
 * Circle safety: by default people share feelings and progress, not amounts.
 * Anything that looks like a money figure or a pay/worth keyword triggers a gentle warn-and-confirm.
 * False negatives are acceptable (it's a nudge, not a filter); false positives should be rare.
 */
export interface MoneyMention { text: string; kind: "amount" | "keyword"; index: number }

/** Words that flag a post on their own. The README lists exactly these (a test checks). */
export const MONEY_KEYWORDS = ["salary", "paycheck", "income", "net worth", "my raise", "bonus", "rent", "debt", "loan", "owe", "mortgage", "credit card balance"] as const;
/** Representative amounts the detector flags. The README lists exactly these (a test checks). */
export const AMOUNT_EXAMPLES = ["$40", "£1,200", "€1.000,50", "¥3000", "₹500", "C$40", "CHF 200", "$1.2m", "5k", "-$50", "$20–30", "40$", "200 bucks", "40 quid", "two grand", "fifty dollars"] as const;

// 1,200.50 · 1.000,50 (European) · 1200 · 12.5
const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`;
const RANGE = String.raw`(?:\s?[–-]\s?(?:${NUM}))?`;
const SYM = String.raw`(?:(?:C|A|NZ|US|HK)\$|[$£€¥₹])`;
const CODES = String.raw`usd|gbp|eur|chf|cad|aud|jpy|inr`;
const UNITS = String.raw`dollars?|bucks|pounds?|euros?|grand|quid|rupees?|yen|${CODES}`;
const WORDNUM = String.raw`(?:a|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a hundred|hundred|a thousand|thousand)(?:[\s-](?:hundred|thousand))?`;

const PATTERNS: Array<[RegExp, MoneyMention["kind"]]> = [
  // -$50 · $ 1,200.50 · C$40 · ¥3000 · $1.2m · $20–30
  [new RegExp(String.raw`(?<![\w$])-?${SYM}\s?(?:${NUM})(?:\s?[kKmM]\b)?${RANGE}`, "g"), "amount"],
  // 40$ · 200€
  [new RegExp(String.raw`\b(?:${NUM})\s?[$£€¥₹](?!\w)`, "g"), "amount"],
  // USD 900 · USD40 · CHF 200
  [new RegExp(String.raw`\b(?:${CODES})\s?(?:${NUM})`, "gi"), "amount"],
  // 300 dollars · 40 bucks · 40 quid · 1,000.50 dollars
  [new RegExp(String.raw`\b(?:${NUM})\s?(?:${UNITS})\b`, "gi"), "amount"],
  // two grand · fifty dollars · a thousand pounds
  [new RegExp(String.raw`\b${WORDNUM}\s(?:dollars?|bucks|pounds?|euros?|grand|quid)\b`, "gi"), "amount"],
  // "5k" / "1.5k", but not race distances ("5k run", "ran a 5k")
  [new RegExp(String.raw`(?<!\bran an? )(?<!\b(?:a|the) )\b\d+(?:\.\d+)?[kK]\b(?!\s*(?:run|race|walk|steps))`, "g"), "amount"],
  // Money words that say a lot on their own. Accepted false positives: "rent a bike", "debt-free" (a warning is one tap).
  [/\b(?:salary|salaries|pay\s?check|paycheque|income|net\s+worth|my\s+raise|bonus|rent|debts?|loans?|owe|owed|owing|mortgage|credit\s+card\s+balance)\b/gi, "keyword"],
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
