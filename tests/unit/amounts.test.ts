import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { detectMoneyMentions, MONEY_KEYWORDS, AMOUNT_EXAMPLES } from "@/lib/circle/amounts";

const flagged = (t: string) => detectMoneyMentions(t).map((m) => m.text.toLowerCase());

describe("detectMoneyMentions", () => {
  it.each([
    ["Saved $500 this month!", "$500"],
    ["moved $ 1,200.50 to my pot", "$ 1,200.50"],
    ["put away 300 dollars", "300 dollars"],
    ["only 40 bucks left", "40 bucks"],
    ["hit 5k in savings", "5k"],
    ["got to £250", "£250"],
    ["€80 on groceries", "€80"],
    ["1.5k cushion now", "1.5k"],
    ["USD 900 in the pot", "usd 900"],
  ])("flags amount in %j", (text, hit) => expect(flagged(text)).toContain(hit));

  it.each(["salary", "paycheck", "pay check", "income", "net worth", "my raise"])("flags keyword %j", (k) => {
    expect(detectMoneyMentions(`Talking about my ${k} today`).length).toBeGreaterThan(0);
  });

  it.each([
    "Did my ritual in 10 minutes",
    "Two weeks in a row!",
    "Finished step 3 of 5",
    "Ran a 5k this morning",
    "Cancelled 2 subscriptions",
    "Lesson 4 was great",
    "I feel 100% better about money",
    "Rising early helps me",
    "Feeling raised up by this circle",
  ])("does not flag %j", (text) => expect(detectMoneyMentions(text)).toEqual([]));

  it("returns each mention once, in order", () => {
    expect(flagged("$50 then $50 then salary")).toEqual(["$50", "salary"]);
  });
});

describe("detectMoneyMentions: rent, debt and currency edge cases", () => {
  it.each([
    ["My rent is due Friday", "rent"],
    ["Finally paid off my debt", "debt"],
    ["The car loan is nearly done", "loan"],
    ["I still owe my sister", "owe"],
    ["Mortgage payment went out", "mortgage"],
    ["My credit card balance scares me", "credit card balance"],
    ["Rent and bills are sorted", "rent"],
  ])("flags keyword in %j", (text, hit) => expect(flagged(text)).toContain(hit));

  it.each([
    ["¥3000 for the trip", "¥3000"],
    ["₹500 a week", "₹500"],
    ["C$40 on books", "c$40"],
    ["A$40 on books", "a$40"],
    ["CHF 200 saved", "chf 200"],
    ["a $1.2m house one day", "$1.2m"],
    ["spent 40 quid", "40 quid"],
    ["account is at -$50", "-$50"],
    ["about $20–30 a week", "$20–30"],
    ["saved two grand", "two grand"],
    ["fifty dollars in the jar", "fifty dollars"],
    ["it was 40$", "40$"],
    ["USD40 left", "usd40"],
    ["€1.000,50 in savings", "€1.000,50"],
    ["1,000.50 dollars in total", "1,000.50 dollars"],
  ])("flags amount in %j", (text, hit) => expect(flagged(text)).toContain(hit));

  it.each([
    "Ran a 5k run on Sunday",
    "Had 3 coffees and no regrets",
    "Week 2 of the ritual",
    "Support is 24/7",
    "Took 10 minutes",
    "Two weeks in a row",
    "One small thing: walk 20 minutes",
    "Grand day out with the kids",
  ])("does not flag %j", (text) => expect(detectMoneyMentions(text)).toEqual([]));

  it("known, accepted false positives (a warning costs one tap): 'rent a bike', 'debt-free mindset'", () => {
    expect(flagged("Going to rent a bike")).toContain("rent");
    expect(flagged("Loved the debt-free mindset lesson")).toContain("debt");
  });

  it("README lists exactly what the code flags", () => {
    const md = readFileSync("README.md", "utf8");
    const line = md.split("\n").find((l) => l.startsWith("- **Amount detection:**"))!;
    for (const k of MONEY_KEYWORDS) expect(line, k).toContain(`"${k}"`);
    for (const ex of AMOUNT_EXAMPLES) {
      expect(line, ex).toContain(`"${ex}"`);
      expect(detectMoneyMentions(ex).length, ex).toBeGreaterThan(0);
    }
  });
});


describe("every listed keyword is actually flagged", () => {
  it.each([...MONEY_KEYWORDS])("%j", (k) => expect(detectMoneyMentions(`about ${k} today`).length).toBeGreaterThan(0));
});
