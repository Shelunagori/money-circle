import { test, expect, type Page } from "@playwright/test";

const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

test("390px: every tab fits the screen and the core flows work by touch", async ({ page, context }) => {
  await context.addCookies([{ name: "demo_user", value: "priya", url: "http://localhost:3100" }]);
  await page.goto("/");
  await expect(page.getByText("Unofficial POC, synthetic data, not affiliated with Mary & Pip.")).toBeVisible();
  await noSideScroll(page);

  const nav = page.getByRole("navigation");
  for (const [label, url] of [["Circle", /\/circle/], ["Learn", /\/learn/], ["Home", /\/$/], ["Ritual", /\/ritual/]] as const) {
    const link = nav.getByRole("link", { name: label });
    const box = (await link.boundingBox())!;
    expect(box.height, `${label} tap target`).toBeGreaterThanOrEqual(44);
    await link.tap();
    await expect(page).toHaveURL(url);
    await expect(link).toHaveAttribute("aria-current", "page");
    await noSideScroll(page);
  }
  // The ritual is a full-screen flow over the tab bar, with its own way out.
  await expect(page.getByTestId("ritual-screen")).toBeVisible();
  await expect(page.getByTestId("step-counter")).toHaveText(/\d \/ 5/);
  await expect(page.getByTestId("ritual-screen").getByTestId("poc-notice")).toBeVisible();
  await page.getByRole("link", { name: "Close the ritual" }).tap();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("this-week")).toBeVisible();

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

  // Post options open as a bottom sheet and close again.
  await page.getByRole("button", { name: /More options/ }).first().tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Switch person from the header and open the ritual.
  await page.getByTitle("Dee").tap();
  await expect(page.getByTitle("Dee")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/ritual");
  await expect(page.locator("[data-testid^=ritual-]").first()).toBeVisible();
  await expect(page.getByTestId("step-why").or(page.getByTestId("ritual-done"))).toBeVisible();
  await noSideScroll(page);
});
