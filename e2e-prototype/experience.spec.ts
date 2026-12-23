import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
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
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask the team something yourself.");
  await expect(page.getByText("Press a question.", { exact: true })).toBeVisible();
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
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

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`whatever you press, the result is on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await question(page);
    await next(page).click();
    // The first one is already open, so it goes last.
    const claims = await page.locator(".cl").all();
    for (const c of [...claims.slice(1), claims[0]!]) {
      await c.click();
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
});

test("the extras are there for anybody who wants them", async ({ page }) => {
  await toEnd(page);
  await page.getByText("Could your own page be tested?").click();
  await page.getByLabel("Visitors to the page each week").fill("500");
  await expect(page.getByText("Don't test this one.")).toBeVisible();
  await page.getByText("Everything on file about this, as software reads it").click();
  expect(JSON.parse(await page.locator(".extras pre").innerText()).claims).toHaveLength(6);
});

test("the whole path works by keyboard alone", async ({ page }) => {
  await page.getByRole("button", { name: "Did people keep the mattress?" }).focus();
  await page.keyboard.press("Enter");
  for (let i = 0; i < 7; i++) { await next(page).focus(); await page.keyboard.press("Enter"); }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask the team something yourself.");
});

for (const width of [320, 375, 768, 1280])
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

test("scattered documents become one answer, with the documents it came from", async ({ page }) => {
  await expect(page.locator(".scatter li")).toHaveCount(7);
  await question(page);
  await expect(page.locator(".joined")).toContainText("put together from 3 of the 7 documents");
  const joined = await page.locator(".joined li").allInnerTexts();
  expect(joined).toHaveLength(3);
  await next(page).click();
  // Every document named on the answer is one the quotes on the next screen come from, and no others are.
  const quoted = new Set<string>();
  for (const c of await page.locator(".cl").all()) {
    if ((await c.getAttribute("aria-expanded")) === "false") await c.click();
    for (const s of await page.locator(".claims .open .lines small").allInnerTexts()) quoted.add(s.replace(/, \d{4}$/, ""));
  }
  expect([...quoted].sort()).toEqual([...joined].sort());
});

test("people and software are given the same fact, and the same gap", async ({ page }) => {
  await toEnd(page);
  await page.getByRole("button", { name: "How small is too small for a test?" }).click();
  const record = async () => JSON.parse(await page.locator("#record").innerText());
  let r = await record();
  await expect(page.locator(".reply .big")).toHaveText(r.answer);
  await expect(page.locator(".reply q").first()).toHaveText(r.sources[0].quote);
  await page.getByRole("button", { name: "Who should we hire next?" }).click();
  r = await record();
  expect(r.answer).toBeNull();
  expect(r.notFound).toContain("hire");
});

for (const width of [320, 375, 1280])
  test(`the last screen leads to the case study, and going round again clears nothing, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await toEnd(page);
    await page.locator("#t-0").click();
    const read = page.getByRole("link", { name: "Read how I built this" });
    await expect(read).toHaveAttribute("href", /case-studies\/capability-atlas\/$/);
    await expect(read).toBeInViewport({ ratio: 1 });
    await expect(next(page)).toBeHidden();
    const opened = page.waitForEvent("popup");
    await page.getByRole("link", { name: /written, checked and approved/ }).press("Enter");
    const workflow = await opened;
    await expect(workflow).toHaveURL(/first-version\/#\/work$/);
    await expect(workflow.getByRole("heading", { level: 1, name: "Workbench" })).toBeVisible();
    await workflow.close();
    const again = page.getByRole("button", { name: "Try another scenario" });
    await expect(again).toBeInViewport({ ratio: 1 });
    await again.press("Enter");
    await expect(page.getByRole("heading", { name: /What do you want to know first/ })).toBeFocused();
    await expect(page.locator("#q-test")).toHaveAttribute("aria-pressed", "true");
    await expect(read).toBeHidden();
  });
