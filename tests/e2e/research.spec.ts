import { test, expect } from "@playwright/test";

test("research dashboard: headlines, charts with hover, tables, event log, synthetic label", async ({ page }) => {
  await page.goto("/research");
  await expect(page.getByTestId("synthetic-banner")).toContainText("Synthetic data");
  await expect(page.getByText("Unofficial POC, synthetic data")).toBeVisible();
  for (const k of ["ritual", "retention", "cancel", "withdrawal", "pulse"]) {
    await expect(page.getByTestId(`headline-${k}`)).toContainText("95% CI");
  }
  const chart = page.getByRole("img", { name: "Weekly retention, circle vs solo" });
  await expect(chart).toBeVisible();
  await chart.scrollIntoViewIfNeeded(); // headline tiles wrap to two rows, so the chart can start below the fold
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await expect(page.getByText(/^Week \d · Circle .* · Solo /).first()).toBeVisible();

  await page.getByText("Show table").first().click();
  await expect(page.getByRole("cell", { name: "W8" }).first()).toBeVisible();
  await expect(page.getByTestId("event-log").locator("tbody tr")).toHaveCount(15);
});
