import { test, expect, type BrowserContext } from "@playwright/test";

test.describe.configure({ mode: "serial" });
const as = (ctx: BrowserContext, user: string) => ctx.addCookies([{ name: "demo_user", value: user, url: "http://localhost:3100" }]);

test("full Money Ritual: five steps, pulse, one small thing, gratitude lands in the journal", async ({ page, context }) => {
  await as(context, "rosa"); // Rosa's ritual is open this week in the seed; Dee is kept untouched for the nudge test
  await page.goto("/ritual");
  await expect(page.getByTestId("ritual-step-look")).toBeVisible();
  await expect(page.getByTestId("step-why")).toContainText("Looking without fixing"); // always visible
  await expect(page.getByText(/low-stakes looks/)).toBeHidden();
  await page.getByText("Read more").click();
  await expect(page.getByText(/low-stakes looks/)).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page.getByTestId("ritual-step-check-in")).toBeVisible();
  await expect(page.getByTestId("step-why")).toContainText("Closing the loop");
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page.getByTestId("ritual-step-pulse")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeDisabled();
  await page.getByRole("radio", { name: /4/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page.getByTestId("ritual-step-small-thing")).toBeVisible();
  await page.getByRole("button", { name: /Read one short lesson/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page.getByTestId("ritual-step-gratitude")).toBeVisible();
  await page.getByRole("textbox").fill("Found $40 I'd forgotten in a jacket");
  await page.getByRole("button", { name: "Finish ritual" }).click();
  await expect(page.getByTestId("ritual-done")).toBeVisible();
  await expect(page.getByRole("link", { name: "Tell your circle" })).toHaveAttribute("href", "/circle?share=ritual");

  await page.goto("/ritual"); // same week: stays done, no second ritual
  await expect(page.getByTestId("ritual-done")).toBeVisible();
  await page.goto("/gratitude");
  await expect(page.getByTestId("gratitude-list")).toContainText("Found $40");
});

test("create a goal, then set up auto-save on it", async ({ page, context }) => {
  await as(context, "jo");
  await page.goto("/goals/new");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByRole("status")).toContainText("name");
  await page.getByLabel("What's it for?").fill("Garden");
  await page.getByLabel("How much would feel like enough?").fill("800");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page).toHaveURL(/\/goals\?created=/);
  await expect(page.getByTestId("goal-Garden")).toContainText("0%");

  const card = page.getByTestId("goal-Garden").locator("..");
  await card.getByRole("button", { name: "Set up auto-save" }).click();
  const sheet = page.getByTestId("autosave-Garden");
  await sheet.getByRole("button", { name: "$50" }).click();
  await sheet.getByRole("button", { name: "Monthly" }).click();
  await sheet.getByRole("button", { name: "Save $50 monthly" }).click();
  await expect(sheet.getByRole("status")).toContainText("run on its own");
  await page.reload();
  await expect(card).toContainText("$50 monthly");
});

test("home score card opens the breakdown; journey shows a current step", async ({ page, context }) => {
  await as(context, "rosa");
  await page.goto("/");
  await page.getByTestId("score-card").click();
  await expect(page).toHaveURL(/\/score/);
  const total = Number(await page.getByTestId("score-total").innerText());
  expect(total).toBeGreaterThanOrEqual(0);
  for (const k of ["runway", "automatic", "subscriptions", "ritual"]) await expect(page.getByTestId(`part-${k}`)).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/fail|behind|poor/i);
  await page.goto("/journey");
  await expect(page.getByTestId("journey-step-1")).toHaveAttribute("data-done", "true");
});

test("no demo user sees an empty subscriptions page or $0.00 anywhere", async ({ page, context }) => {
  for (const user of ["maya", "priya", "jo", "rosa", "dee"]) {
    await context.addCookies([{ name: "demo_user", value: user, url: "http://localhost:3100" }]);
    for (const path of ["/", "/subscriptions", "/goals", "/score", "/circle", "/journey", "/gratitude"]) {
      await page.goto(path);
      await expect(page.locator("main"), `${user} ${path}`).not.toContainText("$0.00");
    }
    await page.goto("/subscriptions");
    expect(await page.locator("[data-testid^=sub-]").count(), user).toBeGreaterThanOrEqual(1);
  }
});

