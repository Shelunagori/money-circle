import { test, expect } from "@playwright/test";

test("/review: case study with problems, limitations, counts and links", async ({ page }) => {
  await page.goto("/review");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const k of ["peer", "cancel", "withdraw", "measure"]) await expect(page.getByTestId(`problem-${k}`)).toBeVisible();
  await expect(page.getByTestId("problem-cancel")).toContainText("How it's measured");
  await expect(page.getByTestId("limitations")).toContainText("paraphrase drift");
  await expect(page.getByTestId("limitations")).toContainText("0.013");
  await expect(page.getByTestId("test-counts")).toContainText(/\d+ unit/);
  await expect(page.getByRole("img", { name: /architecture/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the live demo" })).toHaveAttribute("href", "/");
  await expect(page.getByRole("link", { name: /GitHub/ })).toBeVisible();
  await expect(page.getByTestId("concept-note")).toContainText("unofficial concept built on synthetic data");
});
