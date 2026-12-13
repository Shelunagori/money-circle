import { describe, it, expect } from "vitest";
import { detectMoneyMentions } from "@/lib/circle/amounts";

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
