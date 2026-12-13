import { describe, it, expect } from "vitest";
import { isoWeek, groupStreak } from "@/lib/circle/streak";

const M = ["a", "b", "c", "d", "e"]; // needs 3 of 5
const now = new Date("2026-12-16T12:00:00Z"); // Wednesday; week starts Mon 2026-12-14
const at = (d: string) => new Date(`${d}T10:00:00Z`);
const ci = (users: string[], d: string) => users.map((userId) => ({ userId, at: at(d) }));

describe("isoWeek", () => {
  it("returns the Monday (UTC) of the week", () => {
    expect(isoWeek(at("2026-12-16"))).toBe("2026-12-14");
    expect(isoWeek(at("2026-12-14"))).toBe("2026-12-14");
    expect(isoWeek(at("2026-12-13"))).toBe("2026-12-07");
  });
});

describe("groupStreak", () => {
  it("counts consecutive past weeks where at least half the circle checked in", () => {
    const r = groupStreak([...ci(["a", "b", "c"], "2026-12-08"), ...ci(["a", "b", "d"], "2026-12-02"), ...ci(["a"], "2026-11-25")], M, now);
    expect(r.streak).toBe(2);
  });
  it("an unfinished current week doesn't break the streak, a finished one adds to it", () => {
    const past = ci(["a", "b", "c"], "2026-12-08");
    expect(groupStreak(past, M, now).streak).toBe(1);
    expect(groupStreak([...past, ...ci(["c", "d", "e"], "2026-12-15")], M, now).streak).toBe(2);
  });
  it("counts each member once per week", () => {
    const r = groupStreak([...ci(["a", "a", "a", "b"], "2026-12-08")], M, now);
    expect(r.streak).toBe(0);
  });
  it("reports this week's progress", () => {
    const r = groupStreak(ci(["a", "b"], "2026-12-15"), M, now);
    expect(r.thisWeek).toEqual({ checkedIn: ["a", "b"], needed: 3, met: false });
  });
  it("ignores people who are not members", () => {
    expect(groupStreak(ci(["x", "y", "z"], "2026-12-08"), M, now).streak).toBe(0);
  });
  it("is zero for an empty circle", () => {
    expect(groupStreak([], [], now).streak).toBe(0);
  });
});
