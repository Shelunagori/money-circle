import { describe, it, expect } from "vitest";
import { wilson, diffProps, meanCI } from "@/lib/research/stats";

describe("stats", () => {
  it("wilson interval brackets the proportion and stays in [0,1]", () => {
    const r = wilson(8, 10);
    expect(r.p).toBeCloseTo(0.8);
    expect(r.lo).toBeGreaterThan(0.44); expect(r.lo).toBeLessThan(0.5);
    expect(r.hi).toBeGreaterThan(0.94); expect(r.hi).toBeLessThanOrEqual(1);
    expect(wilson(0, 0)).toEqual({ p: null, lo: null, hi: null, x: 0, n: 0 });
  });
  it("difference of proportions with a 95% interval", () => {
    const d = diffProps({ x: 60, n: 100 }, { x: 40, n: 100 });
    expect(d.diff).toBeCloseTo(0.2);
    expect(d.lo!).toBeCloseTo(0.2 - 1.96 * Math.sqrt(0.6 * 0.4 / 100 + 0.4 * 0.6 / 100), 6);
    expect(d.significant).toBe(true);
    expect(diffProps({ x: 5, n: 10 }, { x: 4, n: 10 }).significant).toBe(false);
    expect(diffProps({ x: 0, n: 0 }, { x: 1, n: 2 }).diff).toBeNull();
  });
  it("mean with a normal-approx interval", () => {
    const m = meanCI([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(m.mean).toBe(5);
    expect(m.n).toBe(8);
    expect(m.lo!).toBeLessThan(5); expect(m.hi!).toBeGreaterThan(5);
    expect(meanCI([]).mean).toBeNull();
  });
});
