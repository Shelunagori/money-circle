import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SubscriptionList } from "@/components/subscriptions/SubscriptionList";

const now = new Date("2026-12-14T12:00:00Z");

describe("subscriptions list", () => {
  it("shows a real empty state, not $0.00, when there are none", () => {
    const html = renderToStaticMarkup(createElement(SubscriptionList, { items: [], monthlyTotalCents: 0, planned: 0, done: 0, now }));
    expect(html).toContain("No subscriptions yet");
    expect(html).not.toContain("$0.00");
  });

  it("shows the total and rows when there are some", () => {
    const items = [{ id: 1, name: "TuneBox", monthlyCents: 1099, lastUsedAt: now, maybeUnused: false, plan: null, kept: false, canPlan: true }];
    const html = renderToStaticMarkup(createElement(SubscriptionList, { items, monthlyTotalCents: 1099, planned: 0, done: 0, now }));
    expect(html).toContain("$10.99");
    expect(html).toContain("TuneBox");
    expect(html).not.toContain("No subscriptions yet");
  });
});
