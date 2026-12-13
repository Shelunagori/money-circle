import { test, expect, type BrowserContext } from "@playwright/test";

test.describe.configure({ mode: "serial" });
const as = (ctx: BrowserContext, user: string) => ctx.addCookies([{ name: "demo_user", value: user, url: "http://localhost:3100" }]);

test("subscription review → 'Did it happen?' → done cancels it and counts", async ({ page, context }) => {
  await as(context, "maya");
  await page.goto("/subscriptions");
  await expect(page.getByRole("heading", { name: "You using all of these?" })).toBeVisible();
  const due = page.getByTestId("due-plans");
  await expect(due).toBeVisible();
  const first = due.locator("[data-testid^=due-]").filter({ has: page.getByRole("button", { name: "Yes, it's cancelled" }) }).first();
  const card = page.getByTestId((await first.getAttribute("data-testid"))!); // pin it: the filter stops matching once answered
  const name = await card.locator("strong").first().innerText();
  const before = await page.getByTestId("follow-through").innerText();
  const doneBefore = Number(before.match(/Followed through: (\d+)/)![1]);

  await card.getByRole("button", { name: "Yes, it's cancelled" }).click();
  await expect(card).toContainText("one less thing");
  await page.reload();
  await expect(page.getByTestId(`sub-${name}`)).toHaveCount(0);
  await expect(page.getByTestId("follow-through")).toContainText(`Followed through: ${doneBefore + 1}`);
});

test("make a cancel plan with a date", async ({ page, context }) => {
  await as(context, "priya");
  await page.goto("/subscriptions");
  const id = await page.locator("[data-testid^=sub-]").filter({ has: page.getByRole("button", { name: "Plan to cancel" }) }).first().getAttribute("data-testid");
  const row = page.getByTestId(id!);
  await row.getByRole("button", { name: "Plan to cancel" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "This week" }).click(); // bottom sheet
  await expect(page.getByTestId(id!)).toContainText("Planning to cancel by");
});

test("Dee: 'Not yet' names the same date as the list; 'keeping it' hides 'Plan to cancel' for good", async ({ page, context }) => {
  await as(context, "dee");
  await page.goto("/subscriptions");
  const due = page.getByTestId("due-plans");
  const cards = due.locator("[data-testid^=due-]");
  // One card per subscription.
  const names = await cards.locator("strong").allInnerTexts();
  expect(names.length).toBeGreaterThanOrEqual(2);
  expect(new Set(names).size).toBe(names.length);

  const [a, b] = names;
  const cardA = cards.filter({ hasText: a });
  await cardA.getByRole("button", { name: "Not yet" }).click();
  const replyA = await cardA.getByRole("status").innerText();
  const date = replyA.match(/ask again on (\w{3} \d{1,2})\./)![1];
  await expect(page.getByTestId(`sub-${a}`).getByTestId("plan-status")).toContainText(`by ${date}.`);

  const cardB = cards.filter({ hasText: b });
  await cardB.getByRole("button", { name: "I'm keeping it" }).click();
  await expect(cardB.getByRole("status")).toContainText("Keeping it");
  await page.reload();
  await expect(page.getByTestId(`sub-${b}`).getByRole("button", { name: "Plan to cancel" })).toHaveCount(0);
  await expect(page.getByTestId(`sub-${b}`).getByTestId("plan-status")).toContainText("keep this one");
  await expect(page.getByTestId("due-plans").getByText(b)).toHaveCount(0);
  // Nothing was cancelled here, so the count didn't move.
  await expect(page.getByTestId("follow-through")).toContainText("Followed through: 1");
});

async function openWithdraw(page: import("@playwright/test").Page) {
  await page.goto("/goals");
  await page.getByRole("link", { name: "Withdraw" }).first().click();
  await page.getByLabel(/available/).fill("50");
  await page.getByRole("button", { name: "Continue" }).click();
  const pause = page.getByTestId("pause-screen");
  await expect(pause).toContainText("This money is for");
  await expect(pause).toContainText("% of the way there");
  return pause;
}

test("withdrawal pause: withdraw less", async ({ page, context }) => {
  await as(context, "jo");
  const pause = await openWithdraw(page);
  await pause.getByRole("button", { name: "Withdraw less" }).click();
  await page.getByLabel("Smaller amount").fill("20");
  await page.getByRole("button", { name: "Withdraw this amount" }).click();
  await expect(page.getByTestId("withdraw-done")).toHaveAttribute("data-outcome", "withdrew_less");
});

test("pause choices have equal visual weight (no highlighted default)", async ({ page, context }) => {
  await as(context, "priya");
  const pause = await openWithdraw(page);
  const buttons = pause.getByTestId("pause-choices").getByRole("button");
  await expect(buttons).toHaveCount(3);
  const styles = await buttons.evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.color, c.boxShadow, c.fontWeight].join("|"); }));
  expect(new Set(styles).size).toBe(1);
});

test("withdrawal pause: keep it", async ({ page, context }) => {
  await as(context, "jo");
  const pause = await openWithdraw(page);
  await pause.getByRole("button", { name: /^Keep it in/ }).click();
  await expect(page.getByTestId("withdraw-done")).toHaveAttribute("data-outcome", "kept");
});

test("withdrawal pause never blocks: full withdrawal goes through and the balance drops", async ({ page, context }) => {
  await as(context, "rosa");
  await page.goto("/goals");
  const card = page.locator("[data-testid^=goal-]").first();
  const before = await card.locator("xpath=..").innerText();
  const pause = await openWithdraw(page);
  await pause.getByRole("button", { name: /^Withdraw \$50/ }).click();
  await expect(page.getByTestId("withdraw-done")).toHaveAttribute("data-outcome", "withdrew_full");
  await page.goto("/goals");
  expect(await page.locator("[data-testid^=goal-]").first().locator("xpath=..").innerText()).not.toBe(before);
});
