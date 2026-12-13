/**
 * Flags questions asking what *this person* should do with money.
 * The Learn assistant explains concepts; it never gives personal financial advice.
 */
const PATTERNS = [
  /\bshould\s+i\b/i,
  /\bshould\s+we\b/i,
  /\bwhat\s+should\s+i\b/i,
  /\bhow\s+much\s+should\b/i,
  /\bwhich\s+(stock|fund|etf|crypto|coin|account|bank)s?\b.*\b(buy|pick|choose|get)\b/i,
  /\b(good|right|bad)\s+time\s+to\s+(buy|sell|invest)\b/i,
  /\b(smart|wise|better)\s+(for\s+me|idea\s+for\s+me)\b/i,
  /\brecommend\b.*\bfor\s+me\b/i,
  /\bfor\s+my\s+(situation|portfolio)\b/i,
  /\bwhat\s+do\s+i\s+do\s+with\s+my\b/i,
];

export function isPersonalAdviceRequest(q: string): boolean {
  return PATTERNS.some((p) => p.test(q));
}
