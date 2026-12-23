import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
const question = (page: Page, name = "Did the new page work?") => page.getByRole("button", { name }).click();
async function toEnd(page: Page) { await question(page); await next(page).click(); }
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("a first-time visitor can finish by picking a question and pressing the one yellow button", async ({ page }) => {
  await expect(page.getByText("Pick a question.")).toBeVisible();
  await expect(next(page)).toBeHidden();
  await toEnd(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask your own.");
  await expect(page.getByText("Press a question.", { exact: true })).toBeVisible();
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`every step says what to do without scrolling, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#hint")).toBeInViewport({ ratio: 1 });
    await question(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(next(page)).toBeInViewport({ ratio: 1 });
    await next(page).click();
    await expect(page.locator("#hint")).toBeInViewport({ ratio: 1 });
  });

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`whatever you press, the result is on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await question(page);
    for (const c of await page.locator(".cl").all()) {
      await c.click();
      await expect(page.locator(".claims .lines li").first()).toBeInViewport({ ratio: 1 });
    }
    await next(page).click();
    for (const t of await page.locator(".tries button").all()) { await t.click(); await expect(page.locator(".reply .big")).toBeInViewport({ ratio: 1 }); }
  });

test("Back and the browser's own Back both return to the step before", async ({ page }) => {
  await question(page, "Which page should we fix next?");
  const answer = page.getByRole("heading", { level: 1, name: "Which page should we fix next?" });
  await expect(answer).toBeFocused();
  await next(page).click();
  await expect(page.getByRole("heading", { name: "Now ask your own." })).toBeVisible();
  await page.goBack();
  await expect(answer).toBeVisible();
  await page.locator("#back").click();
  await expect(page.getByRole("button", { name: "Which page should we fix next?" })).toHaveAttribute("aria-pressed", "true");
});

test("the source opens right under the sentence you pressed", async ({ page }) => {
  await question(page);
  await page.getByRole("button", { name: /fewer than 500 clicks/ }).click();
  await expect(page.locator(".claims").getByText("Under 500 clicks I would not run it.", { exact: false })).toBeVisible();
  await expect(page.locator(".claims .open")).toContainText("Two of them disagreed.");
  await page.getByRole("button", { name: /About two and a half weeks/ }).click();
  await expect(page.locator(".claims .open")).toContainText("the test ran two weeks");
  await expect(page.getByRole("button", { name: /About two and a half weeks/ })).toBeFocused();
});

test("the question box quotes its source, or says nobody wrote it down", async ({ page }) => {
  await toEnd(page);
  await page.getByRole("button", { name: "How small is too small for a test?" }).click();
  await expect(page.locator(".reply")).toContainText("Goodbye interview with the head of page testing");
  await page.getByLabel("Your question").fill("Who should we hire next?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".reply")).toContainText("Nobody here has written that down.");
});

test("the whole path works by keyboard alone", async ({ page }) => {
  await page.getByRole("button", { name: "Did people keep the mattress?" }).focus();
  await page.keyboard.press("Enter");
  await next(page).focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask your own.");
});

for (const width of [320, 375, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any step at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const check = async (at: string) => { expect(await sideways(page), at).toBeLessThanOrEqual(0); expect(await scan(page), at).toEqual([]); };
    await check("start");
    await question(page);
    await check("answer");
    await page.getByRole("slider").fill("60");
    await page.locator("#knowledge").click();
    await check("answer, slider moved and everything open"); await next(page).click(); await check("ask");
    await page.getByRole("button", { name: "Who should we hire next?" }).click();
    for (const d of await page.locator("summary").all()) await d.click();
    await check("end");
  });

test("the answer counts the documents it came from, and quotes every one of them", async ({ page }) => {
  await expect(page.locator(".sub")).toContainText("scattered over 7 documents");
  await question(page, "Which page should we fix next?");
  const quoted = new Set<string>();
  for (const c of await page.locator(".cl").all()) {
    if ((await c.getAttribute("aria-expanded")) === "false") await c.click();
    for (const s of await page.locator(".claims .open .lines small").allInnerTexts()) quoted.add(s.replace(/, \d{4}$/, ""));
  }
  await expect(page.locator(".sub")).toContainText(`put together from ${quoted.size} documents`);
});

const topic = async (page: Page) => JSON.parse(await page.locator("#topic").innerText());
const saved = async (page: Page, button: string) => { const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: button }).click()]); return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") }; };

test("the slider changes what the counts mean, never the counts", async ({ page }) => {
  await question(page);
  const counted = page.locator(".counted"), result = page.locator(".result"), bars = () => page.locator(".count-bar").evaluateAll((b) => b.map((x) => x.getBoundingClientRect().width));
  const words = await counted.innerText(), widths = await bars(), heard = new Set<string>();
  await expect(result).toContainText("The gap is bigger than luck.");
  await page.locator("#knowledge").click();
  const { interactive } = await topic(page);
  for (const r of interactive.readings) {
    await page.getByRole("slider").fill(String(r.moreWereGoingAnyway));
    expect(await counted.innerText()).toBe(words);
    expect(await bars()).toEqual(widths);
    // What software is told is what the person reads, at every stop.
    expect((await result.innerText()).replace(/\s+/g, " ")).toBe(r.conclusion);
    heard.add(await result.locator(".big").innerText());
  }
  expect([...heard]).toEqual(["The gap is bigger than luck.", "Still bigger than luck.", "Now it could just be luck.", "Who saw it explains the whole gap."]);
});

for (const [width, height] of [[345, 647], [1280, 720]] as const)
  test(`the slider is in plain sight and its result stays on the screen, by keyboard, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await question(page);
    await expect(page.getByRole("heading", { name: "Would that answer hold up?" })).toBeInViewport({ ratio: 1 });
    const slider = page.getByRole("slider", { name: /going to a store anyway/ });
    for (let i = 0; i < 30 && !(await slider.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(slider).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    // The threshold: 30 leaves 70, more than the 61 luck could explain. One more press leaves 60, which isn't.
    await expect(page.locator(".result")).toContainText("70 are left. Luck alone could explain about 61, and 70 is more than that.");
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "40 more");
    await expect(page.locator(".result")).toContainText("60 are left. Luck alone could explain about 61, so 60 isn't enough to go on.");
    await expect(slider).toBeInViewport({ ratio: 1 });
    // The bar at the bottom covers what's under it, so being in the window isn't enough.
    const under = await page.evaluate(() => document.querySelector(".result .big")!.getBoundingClientRect().bottom <= document.querySelector(".bar")!.getBoundingClientRect().top);
    expect(under).toBe(true);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
  });

test("the sum behind the slider is in the knowledge view, not on the page", async ({ page }) => {
  await question(page);
  await expect(page.getByText("These are visits, not sales.", { exact: false })).toBeVisible();
  const sum = page.locator(".sum");
  await expect(sum).toBeHidden();
  await page.locator("#knowledge").click();
  for (const s of (await topic(page)).interactive.howItWorks) await expect(sum).toContainText(s.text);
  await expect(sum).toContainText("100 − 61.3 = 38.7");
});

test("only the question with counts behind it has a slider, and it starts over with the question", async ({ page }) => {
  await question(page);
  await page.getByRole("slider").fill("70");
  await page.locator(".cl").nth(1).click();
  await expect(page.getByRole("slider")).toHaveValue("70");
  await page.locator("#back").click();
  await question(page, "Which number is right?");
  await expect(page.getByRole("slider")).toHaveCount(0);
  await page.locator("#back").click();
  await question(page);
  await expect(page.getByRole("slider")).toHaveValue("0");
});

for (const name of ["Did the new page work?", "Did people keep the mattress?", "Which page should we fix next?", "Which number is right?"])
  test(`the knowledge behind the page says everything the page says: ${name}`, async ({ page }) => {
    await question(page, name);
    await page.getByText("View the knowledge behind this page").click();
    const record = await topic(page), quotes = record.sources.flatMap((s: { quotes: { text: string }[] }) => s.quotes.map((q) => q.text));
    expect(record.question).toBe(name);
    expect(record.facts).toHaveLength(6);
    await expect(page.locator(".missing")).toContainText(record.missing);
    const json = await saved(page, "Download JSON"), md = await saved(page, "Download Markdown");
    expect(json.name).toMatch(/\.json$/); expect(md.name).toMatch(/\.md$/);
    expect(JSON.parse(json.text)).toEqual(record);
    for (const c of await page.locator(".cl").all()) {
      if ((await c.getAttribute("aria-expanded")) === "false") await c.click();
      const [label, ...text] = (await c.innerText()).split("\n").filter(Boolean);
      expect(record.facts).toContainEqual(expect.objectContaining({ label, text: text.join(" ") }));
      expect(md.text).toContain(`**${label}:** ${text.join(" ")}`);
      for (const q of await page.locator(".claims .open q").allInnerTexts()) { expect(quotes).toContain(q); expect(md.text).toContain(q); }
    }
  });

test("people and software are given the same fact, and the same gap", async ({ page }) => {
  await toEnd(page);
  await page.getByRole("button", { name: "How small is too small for a test?" }).click();
  await page.getByText("What a search engine or an AI gets").click();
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
    const again = page.getByRole("button", { name: "Try another" });
    await expect(again).toBeInViewport({ ratio: 1 });
    await again.press("Enter");
    await expect(page.getByRole("heading", { name: /What do you want to know first/ })).toBeFocused();
    await expect(page.locator("#q-test")).toHaveAttribute("aria-pressed", "true");
    await expect(read).toBeHidden();
  });
