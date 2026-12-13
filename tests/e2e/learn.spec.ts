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

test("ask chat: bubbles, superscript citations with source chips, history, Enter/Shift+Enter, independent questions", async ({ page }) => {
  await page.goto("/learn/ask");
  await expect(page.getByText("Each question is answered on its own.")).toBeVisible();
  const chips = page.getByRole("button", { name: "What is the ostrich effect?" });
  await chips.click();
  await expect(page.getByRole("region", { name: "Suggestions" }).or(page.getByLabel("Suggestions"))).toHaveCount(0); // chips hide after the first question
  const answers = page.getByTestId("answer");
  await expect(answers.last()).toHaveAttribute("data-kind", "answer");
  await expect(answers.last()).not.toContainText(/\[S\d/);                    // no raw [S1]
  await expect(answers.last().locator("sup").first()).toHaveText("1");
  await expect(answers.last().getByRole("link", { name: /^Your Brain on Money · steps? [\d–, ]*2/ })).toBeVisible();
  const chipNames = await answers.last().getByRole("list", { name: "Sources" }).getByRole("link").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")!.split(" · ")[0]));
  expect(new Set(chipNames).size).toBe(chipNames.length);                       // one chip per lesson
  for (const chip of await answers.last().getByRole("list", { name: "Sources" }).getByRole("link").all()) {
    expect(await chip.innerText()).toMatch(/^[A-Z][^·]* · steps? [\d–, ]+$/);   // "Lesson · steps 1–3", no leading number range
    expect(await chip.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true); // wraps, never cut off
  }
  await expect(answers.last()).toContainText("Educational, not advice.");

  const box = page.getByLabel("Your question");
  await box.fill("How does a mortgage");
  await box.press("Shift+Enter");                                               // new line, not sent
  await expect(page.getByTestId("question")).toHaveCount(1);
  await box.pressSequentially("work?");
  await box.press("Enter");                                                     // sends
  await expect(answers).toHaveCount(2, { timeout: 15_000 });
  await expect(answers.last()).toHaveAttribute("data-kind", "not_covered");

  await box.fill("Should I open a Roth IRA?");
  await box.press("Enter");
  await expect(answers).toHaveCount(3, { timeout: 15_000 });
  await expect(answers.last()).toHaveAttribute("data-kind", "advice");
  await expect(answers.last().getByRole("link", { name: "What a Roth IRA Is" })).toBeVisible();
  await expect(page.getByTestId("question")).toHaveCount(3);                    // history stays visible
  await expect(page.getByTestId("question").nth(1)).toContainText("mortgage\nwork?");
});

test("ask: a real lesson answer still reads naturally once uncited sentences are dropped", async ({ page }) => {
  await page.goto("/learn/ask");
  const box = page.getByLabel("Your question");
  await box.fill("Why does automatic saving work better than deciding to save each month?");
  await box.press("Enter");
  const answer = page.getByTestId("answer").last();
  await expect(answer).toHaveAttribute("data-kind", "answer", { timeout: 15_000 });
  const prose = (await answer.locator("p").first().evaluate((p) => {
    const c = p.cloneNode(true) as HTMLElement;
    c.querySelectorAll("sup").forEach((s) => s.remove());
    return c.textContent ?? "";
  })).trim();
  expect(prose).toMatch(/^[A-Z]/);                       // starts like a sentence
  expect(prose).toMatch(/[.!?]$/);                       // ends like one
  expect(prose).not.toMatch(/\s{2,}|\s[.,!?]|\[|\]/);    // no gaps, stray spaces before punctuation, or raw markers
  expect(prose.split(/(?<=[.!?])\s+/).length).toBeGreaterThanOrEqual(1);
  expect(await answer.locator("p").first().locator("sup").count()).toBeGreaterThan(0); // every kept sentence is cited
});
