import { describe, it, expect } from "vitest";
import { formatCents, parseDollars } from "@/lib/money";

describe("money helpers", () => {
  it("formats", () => {
    expect(formatCents(150000)).toBe("$1,500.00");
    expect(formatCents(150000, { cents: false })).toBe("$1,500");
  });
  it("parses user input to cents", () => {
    expect(parseDollars("$1,200.50")).toBe(120050);
    expect(parseDollars("40")).toBe(4000);
    expect(parseDollars("0")).toBeNull();
    expect(parseDollars("abc")).toBeNull();
    expect(parseDollars("-5")).toBeNull();
  });
});
