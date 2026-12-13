import { test, expect, type Page, type BrowserContext } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const as = (ctx: BrowserContext, user: string) => ctx.addCookies([{ name: "demo_user", value: user, url: "http://localhost:3100" }]);
const composer = (p: Page) => p.getByTestId("composer");

test("amount warning: butter, warn-and-confirm, edit or share anyway", async ({ page, context }) => {
  await as(context, "maya");
  await page.goto("/circle");
  await page.getByLabel("Your post").fill("Saved $500 this month!");
  await composer(page).getByRole("button", { name: "Share" }).click();

  const warn = page.getByTestId("amount-warning");
  await expect(warn).toBeVisible();
  await expect(warn).toContainText("$500");
  await expect(warn).toHaveCSS("background-color", "rgb(245, 232, 192)"); // butter-100, never clay

  await warn.getByRole("button", { name: "Edit my post" }).click();
  await expect(warn).toBeHidden();
  await page.getByLabel("Your post").fill("Saved a little more than usual this month!");
  await composer(page).getByRole("button", { name: "Share" }).click();
  await expect(page.getByTestId("post").first()).toContainText("Saved a little more than usual");

  await page.getByLabel("Your post").fill("Finally talked about my salary with my sister");
  await composer(page).getByRole("button", { name: "Share" }).click();
  await page.getByTestId("amount-warning").getByRole("button", { name: "Share as is" }).click();
  await expect(page.getByTestId("post").first()).toContainText("my salary with my sister");
});

test("reactions toggle", async ({ page, context }) => {
  await as(context, "priya");
  await page.goto("/circle");
  const cheer = page.getByTestId("post").first().getByRole("button", { name: /^Cheer/ });
  await cheer.click();
  await expect(cheer).toHaveAttribute("aria-pressed", "true");
  await cheer.click();
  await expect(cheer).toHaveAttribute("aria-pressed", "false");
});

test("gentle nudge reaches Dee, kindly worded", async ({ page, context }) => {
  await as(context, "maya");
  await page.goto("/circle");
  const dee = page.getByTestId("member-dee");
  await dee.getByRole("button", { name: "Send a gentle nudge" }).click();
  await expect(dee).toContainText("Nudge sent");

  await as(context, "dee");
  await page.goto("/circle");
  await expect(page.getByTestId("nudge-received")).toContainText("Maya is thinking of you");
});

test("mute hides someone's posts; unmute brings them back", async ({ page, context }) => {
  await as(context, "maya");
  await page.goto("/circle");
  const first = page.getByTestId("post").filter({ has: page.getByRole("button", { name: /More options/ }) }).first();
  const label = await first.getAttribute("aria-label");
  const name = label!.replace("Post by ", "");
  await first.getByRole("button", { name: /More options/ }).click();
  await page.getByRole("menuitem", { name: `Mute ${name}` }).click();
  await expect(page.getByRole("article", { name: `Post by ${name}` })).toHaveCount(0);
  await page.getByRole("region", { name: "Circle settings" }).getByRole("button", { name: "Unmute" }).click();
  await expect(page.getByRole("article", { name: `Post by ${name}` }).first()).toBeVisible();
});

test("share a reflection from a finished lesson", async ({ page, context }) => {
  await as(context, "jo");
  await page.goto("/learn/your-brain-on-money?step=5");
  await page.getByRole("link", { name: "share a reflection with your circle" }).click();
  await expect(page.getByRole("radio", { name: "Reflection" })).toHaveAttribute("aria-checked", "true");
  await expect(composer(page)).toContainText("Your Brain on Money");
  await page.getByLabel("Your post").fill("Noticing my avoidance loop is half the battle.");
  await composer(page).getByRole("button", { name: "Share" }).click();
  await expect(page.getByTestId("post").first()).toContainText("Your Brain on Money");
});

test("leave and rejoin", async ({ page, context }) => {
  await as(context, "rosa");
  await page.goto("/circle");
  await page.getByRole("button", { name: "Leave this circle" }).click();
  await page.getByRole("button", { name: "Leave circle" }).click();
  await expect(page.getByText("You've stepped away for now.")).toBeVisible();
  await page.getByRole("button", { name: "Rejoin my circle" }).click();
  await expect(page.getByTestId("streak")).toBeVisible();
});

test("daily post cap: after 10 posts today, the composer says so calmly and keeps the draft", async ({ page, context }) => {
  // Jo: no other spec needs Jo to post successfully (states.spec only aborts Jo's post), so using up Jo's cap is safe.
  await context.addCookies([{ name: "demo_user", value: "jo", url: "http://localhost:3100" }]);
  await page.goto("/circle");
  const composer = page.getByTestId("composer");
  const box = composer.getByLabel("Your post");
  for (let i = 0; i < 11; i++) {
    await box.fill(`Small win number ${i + 1}`);
    await composer.getByRole("button", { name: "Share" }).click();
    const status = composer.getByRole("status");
    await expect(status).toBeVisible();
    if ((await status.innerText()).includes("plenty of sharing")) break;
  }
  await expect(composer.getByRole("status")).toContainText("plenty of sharing for one day");
  await expect(box).not.toHaveValue("");
});
