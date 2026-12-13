import { describe, it, expect } from "vitest";
import { computeScore, ESSENTIALS_CENTS } from "@/lib/score";

const base = { emergencyCents: ESSENTIALS_CENTS * 3, autoSaving: true, unusedActiveSubs: 0, openCancelPlans: 0, ritualsLast4Weeks: 4 };

describe("computeScore", () => {
  it("is 100 when every part is complete", () => {
    const r = computeScore(base);
    expect(r.total).toBe(100);
    expect(r.parts.map((p) => p.key)).toEqual(["runway", "automatic", "subscriptions", "ritual"]);
  });
  it("emergency runway: months of essentials, full credit at 3 months", () => {
    const r = computeScore({ ...base, emergencyCents: ESSENTIALS_CENTS * 1.5 });
    const p = r.parts.find((x) => x.key === "runway")!;
    expect(p.value).toBe(50);
    expect(p.detail).toBe("1.5 months of essentials");
  });
  it("each part has a small, kind next step when not complete", () => {
    const r = computeScore({ emergencyCents: 0, autoSaving: false, unusedActiveSubs: 2, openCancelPlans: 1, ritualsLast4Weeks: 1 });
    for (const p of r.parts) {
      expect(p.value).toBeLessThan(100);
      expect(p.next).toBeTruthy();
      expect(p.next).not.toMatch(/fail|bad|behind|poor|should/i);
    }
  });
  it("an open cancel plan earns partial credit for subscriptions", () => {
    const none = computeScore({ ...base, unusedActiveSubs: 1, openCancelPlans: 0 }).parts.find((p) => p.key === "subscriptions")!;
    const planned = computeScore({ ...base, unusedActiveSubs: 1, openCancelPlans: 1 }).parts.find((p) => p.key === "subscriptions")!;
    expect(planned.value).toBeGreaterThan(none.value);
  });
  it("labels the total gently", () => {
    expect(computeScore(base).label).toBe("Growing strong");
    expect(computeScore({ emergencyCents: 0, autoSaving: false, unusedActiveSubs: 3, openCancelPlans: 0, ritualsLast4Weeks: 0 }).label).toBe("Just getting started");
  });
});
