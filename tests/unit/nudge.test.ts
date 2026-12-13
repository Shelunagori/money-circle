import { describe, it, expect } from "vitest";
import { canNudge, NUDGE_TEXT } from "@/lib/circle/nudge";

describe("canNudge", () => {
  const base = { from: "maya", to: "dee", targetCheckedIn: false, sentThisWeek: [] as { from: string; to: string }[] };
  it("allows a nudge to someone who hasn't checked in", () => expect(canNudge(base)).toEqual({ ok: true }));
  it("not to yourself", () => expect(canNudge({ ...base, to: "maya" })).toEqual({ ok: false, reason: "self" }));
  it("not to someone who already checked in", () => expect(canNudge({ ...base, targetCheckedIn: true })).toEqual({ ok: false, reason: "already_checked_in" }));
  it("once per sender per week", () => expect(canNudge({ ...base, sentThisWeek: [{ from: "maya", to: "dee" }] })).toEqual({ ok: false, reason: "already_nudged" }));
  it("at most two nudges reach one person per week", () => {
    const sent = [{ from: "jo", to: "dee" }, { from: "rosa", to: "dee" }];
    expect(canNudge({ ...base, sentThisWeek: sent })).toEqual({ ok: false, reason: "enough_nudges" });
  });
  it("nudge copy is warm and pressure-free", () => {
    const t = NUDGE_TEXT("Maya");
    expect(t).toContain("Maya");
    expect(t).not.toMatch(/missed|behind|failed|again|should|streak/i);
  });
});
