import { test, expect } from "@playwright/test";

test("lesson player: counter, next/prev, play/pause", async ({ page }) => {
  await page.goto("/learn/your-brain-on-money");
  const counter = page.getByTestId("step-counter");
  await expect(counter).toHaveText("1 / 5");
  await expect(page.getByRole("button", { name: "Previous step" })).toBeDisabled();

  await page.getByRole("button", { name: "Next step" }).click();
  await expect(counter).toHaveText("2 / 5");
  await expect(page.getByTestId("step-title")).toHaveText("The ostrich effect");
  await expect(page.getByRole("img", { name: "The ostrich effect" })).toBeVisible();

  await page.getByRole("button", { name: "Previous step" }).click();
  await expect(counter).toHaveText("1 / 5");

  await page.getByTestId("play-toggle").click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.getByTestId("play-toggle").click();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("deep link to a cited step", async ({ page }) => {
  await page.goto("/learn/what-a-roth-ira-is?step=2");
  await expect(page.getByTestId("step-counter")).toHaveText("2 / 5");
  await expect(page.getByTestId("step-title")).toHaveText("Tax now, not later");
});

test("ask: cited answer, out-of-scope, advice redirect, disclaimer", async ({ page }) => {
  await page.goto("/learn/ask");
  await expect(page.getByText("Educational, not advice.")).toBeVisible();

  await page.getByRole("button", { name: "What is the ostrich effect?" }).click();
  const answer = page.getByTestId("answer");
  await expect(answer).toHaveAttribute("data-kind", "answer");
  await expect(answer.getByRole("link", { name: /Your Brain on Money · Step 2/ })).toBeVisible();

  await page.getByLabel("Your question").fill("How does a mortgage work?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(answer).toHaveAttribute("data-kind", "not_covered");

  await page.getByLabel("Your question").fill("Should I open a Roth IRA?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(answer).toHaveAttribute("data-kind", "advice");
  await expect(answer.getByRole("link", { name: "What a Roth IRA Is" })).toBeVisible();
});
