import { test, expect } from "@playwright/test";

// A first-time visitor: no cookies at all (other specs start with the intro already seen).
test.use({ storageState: { cookies: [], origins: [] } });

test("first visit: a short intro sheet explains the demo once, then never again", async ({ page }) => {
  await page.goto("/");
  const intro = page.getByRole("dialog", { name: "Welcome to Money Circle" });
  await expect(intro).toBeVisible();
  await expect(intro.getByText("Welcome to Money Circle", { exact: true })).toHaveCount(1); // heading shown once
  await expect(intro).toContainText("synthetic");
  await expect(intro).toContainText(/switch/i);
  await expect(intro).toContainText(/no real money/i);
  await intro.getByRole("button", { name: "Got it" }).click();
  await expect(intro).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Welcome to Money Circle" })).toHaveCount(0);
  await page.goto("/circle");
  await expect(page.getByRole("dialog", { name: "Welcome to Money Circle" })).toHaveCount(0);
});
