import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CircleFeed } from "@/components/circle/CircleFeed";

describe("Circle feed", () => {
  it("empty: says what to share and offers a first step, instead of a blank space", () => {
    const html = renderToStaticMarkup(createElement(CircleFeed, { posts: [], now: new Date() }));
    expect(html).toContain('data-testid="feed-empty"');
    expect(html).toContain("Nothing shared yet");
    expect(html).toMatch(/feelings and progress/);
    expect(html).toContain("Share one small thing");
  });
  it("with posts: no empty state", () => {
    const post = { id: 1, kind: "win" as const, body: "Packed lunch", at: new Date(), lessonTitle: null, lessonSlug: null, author: { id: "jo", name: "Jo", avatarColor: "#fff" }, mine: false, reactions: [] };
    const html = renderToStaticMarkup(createElement(CircleFeed, { posts: [post], now: new Date() }));
    expect(html).toContain("Packed lunch");
    expect(html).not.toContain("feed-empty");
  });
});
