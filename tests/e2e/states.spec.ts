import { test, expect, type Page, type Route } from "@playwright/test";

// Jo: no other spec leaves Jo's circle or changes Jo's posts, so these can run alongside them.
test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "demo_user", value: "jo", url: "http://localhost:3100" }]);
});

/** Server actions are POSTs to the page with a Next-Action header. */
const isAction = (r: Route) => r.request().method() === "POST" && !!r.request().headers()["next-action"];
const failActions = (page: Page, path: string) => page.route(path, (r) => (isAction(r) ? r.abort("failed") : r.fallback()));
const slowActions = (page: Page, path: string, ms: number) =>
  page.route(path, async (r) => { if (isAction(r)) await new Promise((x) => setTimeout(x, ms)); await r.fallback(); });

test("Circle says plainly that it's private", async ({ page }) => {
  await page.goto("/circle");
  const note = page.getByTestId("circle-private");
  await expect(note).toBeVisible();
  await expect(note).toContainText("Private");
  await expect(note).toContainText(/only the \d people in this circle/i);
});

test("Home → Circle on a slow network shows a loading screen, not a frozen page", async ({ page }) => {
  // Delay every request for Circle's data, as a slow network would.
  await page.route("**/circle**", async (r) => {
    const h = r.request().headers();
    if (h["rsc"]) await new Promise((x) => setTimeout(x, 2000)); // prefetches too: a slow network slows everything
    await r.fallback();
  });
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: /circle/i }).click();
  await expect(page.getByTestId("page-loading")).toBeVisible();
  await expect(page.getByTestId("circle-private")).toBeVisible({ timeout: 15_000 });
});

test("Ask: slow answer shows typing; a failed request says so and offers a retry that works", async ({ page }) => {
  await page.goto("/learn/ask");
  await slowActions(page, "**/learn/ask", 1500);
  await page.getByRole("button", { name: "What is the ostrich effect?" }).click();
  await expect(page.getByTestId("typing")).toBeVisible();
  await expect(page.getByTestId("answer").last()).toHaveAttribute("data-kind", "answer", { timeout: 15_000 });
  await page.unroute("**/learn/ask");

  await failActions(page, "**/learn/ask");
  const box = page.getByLabel("Your question");
  await box.fill("Why does automatic saving work?");
  await box.press("Enter");
  const err = page.getByTestId("answer").last();
  await expect(err).toHaveAttribute("data-kind", "error");
  await expect(err).toContainText("couldn't reach");
  await page.unroute("**/learn/ask");
  await err.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("answer").last()).toHaveAttribute("data-kind", "answer", { timeout: 15_000 });
});

test("Circle: a failed post keeps the draft and says what happened", async ({ page }) => {
  await page.goto("/circle");
  await failActions(page, "**/circle**");
  const composer = page.getByTestId("composer");
  await composer.getByLabel("Your post").fill("Packed lunch three days running");
  await composer.getByRole("button", { name: "Share" }).click();
  await expect(composer.getByRole("alert")).toContainText("Couldn't share");
  await expect(composer.getByLabel("Your post")).toHaveValue("Packed lunch three days running");
  await expect(composer.getByRole("button", { name: "Share" })).toBeEnabled();
});

test("Circle: a failed cheer is undone and explained", async ({ page }) => {
  await page.goto("/circle");
  const post = page.getByTestId("post").first();
  const cheer = post.locator("button[aria-pressed=false]").first();
  const before = await cheer.innerText();
  await failActions(page, "**/circle**");
  await cheer.click();
  await expect(post.getByRole("alert")).toContainText("Couldn't");
  await expect(cheer).toHaveText(before);
  await expect(cheer).toHaveAttribute("aria-pressed", "false");
});
