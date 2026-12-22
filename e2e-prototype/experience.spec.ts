import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); await page.locator("#intro-skip").click(); });
const next = (page: Page) => page.locator("#next");
const question = (page: Page, name = "Did the new page work?") => page.getByRole("button", { name }).click();
/** Presses the one button until the last step. */
async function toEnd(page: Page) { await question(page); for (let i = 0; i < 7; i++) await next(page).click(); }
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("a first-time visitor can finish by picking a question and pressing the one yellow button", async ({ page }) => {
  await expect(page.getByText("Pick a question to start.")).toBeVisible();
  await expect(next(page)).toBeHidden();
  await toEnd(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask it something yourself.");
  await expect(page.getByText("Press a question.")).toBeVisible();
});

for (const [width, height] of [[1280, 720], [390, 700]] as const)
  test(`every step says what to do without scrolling, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#hint")).toBeInViewport({ ratio: 1 });
    await question(page);
    for (let i = 0; i < 7; i++) {
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
      await expect(next(page)).toBeInViewport({ ratio: 1 });
      await next(page).click();
    }
    await expect(page.locator("#hint")).toBeInViewport({ ratio: 1 });
  });

test("every press of the button changes what is on the screen", async ({ page }) => {
  await question(page);
  let before = await page.locator("main").innerText();
  for (let i = 0; i < 7; i++) {
    await next(page).click();
    const after = await page.locator("main").innerText();
    expect(after, `press ${i + 1}`).not.toBe(before);
    before = after;
  }
});

for (const [width, height] of [[1280, 720], [390, 700]] as const)
  test(`whatever you press, the result is on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await question(page);
    await next(page).click();
    for (const c of await page.locator(".cl").all()) {
      if ((await c.getAttribute("aria-expanded")) === "false") await c.click();
      await expect(page.locator(".claims .lines li").first()).toBeInViewport({ ratio: 1 });
    }
    for (let i = 0; i < 5; i++) await next(page).click();
    await page.getByLabel(/Drag this/).fill("570");
    await expect(page.getByText("Too close to call.")).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".r0 .track-bar")).toBeInViewport({ ratio: 1 });
    await next(page).click();
    for (const t of await page.locator(".tries button").all()) { await t.click(); await expect(page.locator(".reply .big")).toBeInViewport({ ratio: 1 }); }
  });

test("Back and the browser's own Back both return to the step before", async ({ page }) => {
  await question(page, "Which page should we fix next?");
  await expect(page.getByRole("heading", { name: /What each page earns per visitor/ })).toBeFocused();
  await next(page).click();
  await expect(page.getByRole("heading", { name: "Who says so?" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: /What each page earns per visitor/ })).toBeVisible();
  await page.locator("#back").click();
  await expect(page.getByRole("button", { name: "Which page should we fix next?" })).toHaveAttribute("aria-pressed", "true");
});

test("the source opens right under the sentence you pressed", async ({ page }) => {
  await question(page);
  await next(page).click();
  await page.getByRole("button", { name: /fewer than 500 clicks/ }).click();
  await expect(page.getByText("Under 500 clicks I would not run it.", { exact: false })).toBeVisible();
  await expect(page.locator(".claims")).toContainText("Two of them disagreed.");
  await page.getByRole("button", { name: /About two and a half weeks/ }).click();
  await expect(page.locator(".claims .open")).toContainText("the test ran two weeks");
  await expect(page.locator(".pile .on")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /About two and a half weeks/ })).toBeFocused();
});

test("the slider reads the test honestly when the gap closes", async ({ page }) => {
  await question(page);
  for (let i = 0; i < 6; i++) await next(page).click();
  const held = page.getByLabel(/Drag this/);
  await held.fill("570");
  await expect(page.getByText("Too close to call.")).toBeVisible();
  await held.fill("700");
  await expect(page.getByText("The new page did worse than the old one.")).toBeVisible();
  await held.fill("400");
  await expect(page.getByText("The new page earned about 200 of the 600.")).toBeVisible();
});

test("the question box quotes its source, or says nobody wrote it down", async ({ page }) => {
  await toEnd(page);
  await page.getByRole("button", { name: "How small is too small for a test?" }).click();
  await expect(page.locator(".reply")).toContainText("Goodbye interview with the head of page testing");
  await page.getByLabel("Your question").fill("Who should we hire next?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".reply")).toContainText("Nobody here has written that down.");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByText("Pick a question to start.")).toBeVisible();
});

test("the extras are there for anybody who wants them", async ({ page }) => {
  await toEnd(page);
  await page.getByText("Could your own page be tested?").click();
  await page.getByLabel("Visitors to the page each week").fill("500");
  await expect(page.getByText("Don't test this one.")).toBeVisible();
  await page.getByText("See the facts the way a machine reads them").click();
  expect(JSON.parse(await page.locator("pre").innerText()).claims).toHaveLength(6);
  await page.getByText("Read the coin-flip story as text").click();
  await page.getByLabel("Search it").fill("coin puts");
  await expect(page.getByText("1 of 5 steps mention it")).toBeVisible();
});

test("the whole path works by keyboard alone", async ({ page }) => {
  await page.getByRole("button", { name: "Did people keep the mattress?" }).focus();
  await page.keyboard.press("Enter");
  for (let i = 0; i < 7; i++) { await next(page).focus(); await page.keyboard.press("Enter"); }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask it something yourself.");
});

for (const width of [320, 390, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any step at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const check = async (at: string) => { expect(await sideways(page), at).toBeLessThanOrEqual(0); expect(await scan(page), at).toEqual([]); };
    await check("start");
    await question(page);
    for (let i = 0; i < 7; i++) { await check(`press ${i}`); await next(page).click(); }
    await page.getByRole("button", { name: "Who should we hire next?" }).click();
    for (const d of await page.locator("summary").all()) await d.click();
    await check("end");
  });
