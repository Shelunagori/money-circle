import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AppError from "@/app/(app)/error";

describe("app error screen", () => {
  it("is calm, offers a retry, and never shows the raw error", () => {
    const html = renderToStaticMarkup(createElement(AppError, { error: Object.assign(new Error("ECONNREFUSED db secret-host:5432"), { digest: "abc" }), reset: () => {} }));
    expect(html).toContain("Something went wrong");
    expect(html).toContain("Try again");
    expect(html).not.toContain("ECONNREFUSED");
    expect(html).not.toContain("secret-host");
  });
});
