import { test, expect, type Page } from "@playwright/test";

const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

test("390px: every tab fits the screen and the core flows work by touch", async ({ page, context }) => {
  await context.addCookies([{ name: "demo_user", value: "priya", url: "http://localhost:3100" }]);
  await page.goto("/");
  await expect(page.getByText("Unofficial POC, synthetic data, not affiliated with Mary & Pip.")).toBeVisible();
  await noSideScroll(page);

  const nav = page.getByRole("navigation");
  for (const [label, url] of [["Ritual", /\/ritual/], ["Circle", /\/circle/], ["Learn", /\/learn/], ["Home", /\/$/]] as const) {
    const link = nav.getByRole("link", { name: label });
    const box = (await link.boundingBox())!;
    expect(box.height, `${label} tap target`).toBeGreaterThanOrEqual(44);
    await link.tap();
    await expect(page).toHaveURL(url);
    await noSideScroll(page);
  }

  for (const path of ["/score", "/journey", "/gratitude", "/goals", "/goals/new", "/subscriptions", "/learn/ask"]) {
    await page.goto(path);
    await noSideScroll(page);
  }

  // Post to the circle by touch, through the amount warning.
  await page.goto("/circle");
  await page.getByRole("textbox").first().fill("Moved $50 into my cushion, small but mine");
  await page.getByRole("button", { name: /share/i }).first().tap();
  await expect(page.getByText("Just checking before you share")).toBeVisible();
  await noSideScroll(page);

  // Switch person from the header and open the ritual.
  await page.getByTitle("Dee").tap();
  await expect(page.getByTitle("Dee")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/ritual");
  await expect(page.locator("[data-testid^=ritual-]").first()).toBeVisible();
  await expect(page.getByTestId("step-why").or(page.getByTestId("ritual-done"))).toBeVisible();
  await noSideScroll(page);
});
