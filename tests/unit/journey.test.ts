import { describe, it, expect } from "vitest";
import { deriveJourney } from "@/lib/journey";

describe("deriveJourney", () => {
  it("ticks steps off one by one from real state", () => {
    const j = deriveJourney({ accountsConnected: true, emergencyCents: 50_000, autoSaving: false, ritualsCompleted: 0 });
    expect(j.steps.map((s) => s.done)).toEqual([true, false, false, false]);
    expect(j.current).toBe(2);
  });
  it("is complete when all four are done", () => {
    const j = deriveJourney({ accountsConnected: true, emergencyCents: 200_000, autoSaving: true, ritualsCompleted: 3 });
    expect(j.steps.every((s) => s.done)).toBe(true);
    expect(j.current).toBeNull();
  });
  it("starts with connecting accounts", () => {
    expect(deriveJourney({ accountsConnected: false, emergencyCents: 0, autoSaving: false, ritualsCompleted: 0 }).steps[0].title).toMatch(/Connect/);
  });
});
