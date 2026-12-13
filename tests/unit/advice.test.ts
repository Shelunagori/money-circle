import { describe, it, expect } from "vitest";
import { isPersonalAdviceRequest } from "@/lib/safety/advice";

describe("isPersonalAdviceRequest", () => {
  it.each([
    "Should I open a Roth IRA?",
    "should i put my savings in bitcoin",
    "Which stock should I buy?",
    "How much should I invest each month?",
    "Is now a good time to buy index funds?",
    "What should I do with my $10k bonus?",
    "Is it smart for me to pay off debt or invest?",
    "Recommend a fund for me",
  ])("flags: %s", (q) => expect(isPersonalAdviceRequest(q)).toBe(true));

  it.each([
    "What is a Roth IRA?",
    "Why does automatic saving work?",
    "How is an emergency fund measured?",
    "What is the ostrich effect?",
    "Why should the ritual end on gratitude?",
  ])("allows: %s", (q) => expect(isPersonalAdviceRequest(q)).toBe(false));
});
