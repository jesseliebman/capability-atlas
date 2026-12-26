import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
const question = (page: Page, name = "Did the new page work?") => page.getByRole("button", { name }).click();
async function toEnd(page: Page) { await question(page); await next(page).click(); }
/** The slider is one press away, under the counts. */
const openTest = (page: Page) => page.locator("#holds").click();
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("a first-time visitor can finish by picking a question and pressing the one red button", async ({ page }) => {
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
    await page.locator("#team").click();
    await expect(page.locator(".team .conflict")).toBeInViewport({ ratio: 1 });
    for (const c of await page.locator(".claims .cl").all()) {
      if ((await c.getAttribute("aria-expanded")) === "true") await c.click();
      await c.click();
      await expect(page.locator(".claims .lines li").first()).toBeInViewport({ ratio: 1 });
    }
    await next(page).click();
    for (const t of await page.locator(".tries button").all()) { await t.click(); await expect(page.locator(".reply .big")).toBeInViewport({ ratio: 1 }); }
  });

test("Back and the browser's own Back both return to the step before", async ({ page }) => {
  await question(page, "How do we pick a page to fix?");
  const answer = page.getByRole("heading", { level: 1, name: "How do we pick a page to fix?" });
  await expect(answer).toBeFocused();
  await next(page).click();
  await expect(page.getByRole("heading", { name: "Now ask your own." })).toBeVisible();
  await page.goBack();
  await expect(answer).toBeVisible();
  await page.locator("#back").click();
  await expect(page.getByRole("button", { name: "How do we pick a page to fix?" })).toHaveAttribute("aria-pressed", "true");
});

test("the source opens right under the sentence you pressed", async ({ page }) => {
  await question(page);
  await expect(page.locator(".team .cl").first()).toBeHidden();
  // Two presses from the start: the question, then this. The sentence whose sources disagreed is already open.
  await page.locator("#team").click();
  await expect(page.getByRole("button", { name: /Under 500 clicks, don't test/ })).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".claims").getByText("Under 500 clicks I would not run it.", { exact: false })).toBeVisible();
  await expect(page.locator(".claims .open")).toContainText("Two documents disagreed.");
  await page.getByRole("button", { name: /About two and a half weeks/ }).click();
  await expect(page.locator(".claims .open")).toContainText("the test ran two weeks");
  await expect(page.getByRole("button", { name: /About two and a half weeks/ })).toBeFocused();
});

test("the question box quotes its source, or says it couldn't find one", async ({ page }) => {
  await toEnd(page);
  await page.getByRole("button", { name: "How small is too small for a test?" }).click();
  await expect(page.locator(".reply")).toContainText("Goodbye interview with the head of page testing");
  await page.getByLabel("Your question").fill("Who should we hire next?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".reply")).toContainText("I couldn't find that.");
  await expect(page.locator(".reply")).toContainText("These may not answer it.");
  // On file, in words the box doesn't know. It must not say nobody wrote it down.
  await page.getByLabel("Your question").fill("How many readers was each page shown to?");
  await page.keyboard.press("Enter");
  await expect(page.locator("#record")).toContainText("How many readers was each page shown to?");
  await expect(page.locator(".reply")).toContainText("I couldn't find that.");
  await expect(page.locator(".reply")).not.toContainText("Nobody wrote");
});

test("the whole path works by keyboard alone", async ({ page }) => {
  await page.getByRole("button", { name: "Did people keep the mattress?" }).focus();
  await page.keyboard.press("Enter");
  await next(page).focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask your own.");
});

for (const width of [320, 345, 375, 390, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any step at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Measured from the end of the page, where nothing is left half under the bar at the bottom.
    const check = async (at: string) => { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); expect(await sideways(page), at).toBeLessThanOrEqual(0); expect(await scan(page), at).toEqual([]); };
    await check("start");
    await question(page);
    await check("answer");
    await openTest(page); await page.getByRole("slider").fill("60");
    await page.locator("#knowledge").click();
    await check("answer, slider moved and everything open"); await next(page).click(); await check("ask");
    await page.getByRole("button", { name: "When does the return window close?" }).click();
    for (const d of await page.locator("summary").all()) await d.click();
    await check("end");
  });

test("the answer counts the documents it came from, and quotes every one of them", async ({ page }) => {
  await expect(page.locator(".aside")).toContainText("scattered over 7 documents");
  await question(page, "How do we pick a page to fix?");
  const quoted = new Set<string>();
  await page.locator("#team").click();
  for (const c of await page.locator(".cl").all()) {
    if ((await c.getAttribute("aria-expanded")) === "false") await c.click();
    for (const s of await page.locator(".claims .open .lines small").allInnerTexts()) quoted.add(s.replace(/, \d{4}$/, ""));
  }
  await expect(page.locator(".sub")).toContainText(`From ${quoted.size} documents`);
});

const topic = async (page: Page) => JSON.parse(await page.locator("#topic").innerText());
const saved = async (page: Page, button: string) => { const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: button }).click()]); return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") }; };

test("the slider changes what the counts mean, never the counts", async ({ page }) => {
  await question(page); await openTest(page);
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
  expect([...heard]).toEqual(["The gap is bigger than luck.", "Still bigger than luck.", "Now it could just be luck.", "That explains the whole gap."]);
});

for (const [width, height] of [[345, 647], [1280, 720]] as const)
  test(`the way to the slider is in plain sight and its result stays on the screen, by keyboard, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await question(page);
    await expect(page.getByRole("heading", { name: "Would that answer hold up?" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("slider")).toHaveCount(0);
    await page.locator("#holds").focus(); await page.keyboard.press("Enter"); await expect(page.locator("#holds")).toBeFocused();
    const slider = page.getByRole("slider", { name: /How many extra were going anyway/ });
    for (let i = 0; i < 30 && !(await slider.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(slider).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    // The threshold: 30 leaves 70, more than the 61 luck could explain. One more press leaves 60, which isn't.
    await expect(page.locator(".result")).toContainText("70 are left. Luck alone could explain about 61.");
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "40 more");
    await expect(page.locator(".result")).toContainText("60 are left. Luck alone could explain about 61.");
    await expect(slider).toBeInViewport({ ratio: 1 });
    // The bar at the bottom covers what's under it, so being in the window isn't enough.
    const under = await page.evaluate(() => document.querySelector(".result .big")!.getBoundingClientRect().bottom <= document.querySelector(".bar")!.getBoundingClientRect().top);
    expect(under).toBe(true);
    await expect(next(page)).toBeInViewport({ ratio: 1 });
  });

test("the sum behind the slider is in the knowledge view, not on the page", async ({ page }) => {
  await question(page);
  await expect(page.getByText("Store visits, not sales.")).toBeVisible();
  const sum = page.locator(".sum");
  await expect(sum).toBeHidden();
  await page.locator("#knowledge").click();
  for (const s of (await topic(page)).interactive.howItWorks) await expect(sum).toContainText(s.text);
  await expect(sum).toContainText("100 − 61.3 = 38.7");
});

test("only the question with counts behind it has a slider, and it starts over with the question", async ({ page }) => {
  await question(page); await openTest(page);
  await page.getByRole("slider").fill("70");
  await page.locator(".cl").first().click();
  await expect(page.getByRole("slider")).toHaveValue("70");
  await page.locator("#back").click();
  await question(page, "Which number is right?");
  await expect(page.getByRole("slider")).toHaveCount(0);
  await page.locator("#back").click();
  await question(page); await expect(page.getByRole("slider")).toHaveCount(0); await openTest(page);
  await expect(page.getByRole("slider")).toHaveValue("0");
});

for (const name of ["Did the new page work?", "Did people keep the mattress?", "How do we pick a page to fix?", "Which number is right?"])
  test(`the knowledge behind the page says everything the page says: ${name}`, async ({ page }) => {
    await question(page, name);
    await page.getByText("See what an AI would be given").click();
    const record = await topic(page), quotes = record.sources.flatMap((s: { quotes: { text: string }[] }) => s.quotes.map((q) => q.text));
    expect(record.question).toBe(name);
    expect(record.facts).toHaveLength(6);
    await expect(page.locator(".missing")).toContainText(record.missing);
    const json = await saved(page, "Download JSON"), md = await saved(page, "Download Markdown");
    expect(json.name).toMatch(/\.json$/); expect(md.name).toMatch(/\.md$/);
    expect(JSON.parse(json.text)).toEqual(record);
    const line = (await page.locator(".answer .cl").innerText()).replace(/\s+/g, " ").trim();
    expect(record.answer.text).toBe(line);
    expect(md.text).toContain(`## The answer\n\n${line}`);
    await page.locator("#team").click();
    // A closed row in the team's list says less. Opened, it says all of it.
    for (const c of await page.locator(".claims:not(.answer) .cl").all()) {
      if ((await c.getAttribute("aria-expanded")) === "false") await c.click();
      const [label, ...text] = (await c.innerText()).split("\n").filter(Boolean);
      expect(record.facts).toContainEqual(expect.objectContaining({ label, text: text.join(" ").replace(/\s+/g, " ") }));
      expect(md.text).toContain(`**${label}:** ${text.join(" ").replace(/\s+/g, " ")}`);
      for (const q of await page.locator(".claims .open q").allInnerTexts()) { expect(quotes).toContain(q); expect(md.text).toContain(q); }
    }
  });

test("people and software are given the same fact, and the same gap", async ({ page }) => {
  await toEnd(page);
  await page.getByRole("button", { name: "How small is too small for a test?" }).click();
  await page.getByText("See what an AI would be given").click();
  const record = async () => JSON.parse(await page.locator("#record").innerText());
  let r = await record();
  await expect(page.locator(".reply .big")).toHaveText(r.answer);
  await expect(page.locator(".reply q").first()).toHaveText(r.sources[0].quote);
  await page.getByRole("button", { name: "When does the return window close?" }).click();
  r = await record();
  expect(r.answer).toBeNull();
  await expect(page.locator(".reply")).toContainText(r.missing);
});

for (const width of [320, 375, 1280])
  test(`the last screen leads to the case study, and going round again clears nothing, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await toEnd(page);
    await page.locator("#t-0").click();
    // The first screen has a link with the same words, so this is the button in the bar.
    const read = page.locator("#built");
    await expect(read).toHaveText("How I made it");
    await expect(read).toHaveAttribute("href", /case-studies\/capability-atlas\/$/);
    await expect(read).toBeInViewport({ ratio: 1 });
    await expect(next(page)).toBeHidden();
    // Nobody is left at a dead end.
    const on = page.getByRole("region", { name: "Try another app" }).getByRole("link");
    expect(await on.evaluateAll((all) => all.map((a) => new URL((a as HTMLAnchorElement).href).pathname))).toEqual(["/queryforge/", "/productfoundry-ai/", "/jesse-liebman-portfolio/"]);
    const opened = page.waitForEvent("popup");
    await page.getByRole("link", { name: /how a page gets approved/ }).press("Enter");
    const workflow = await opened;
    await expect(workflow).toHaveURL(/first-version\/#\/work$/);
    await expect(workflow.getByRole("heading", { level: 1, name: "Workbench" })).toBeVisible();
    await workflow.close();
    const again = page.getByRole("button", { name: "Try another" });
    await expect(again).toBeInViewport({ ratio: 1 });
    await again.press("Enter");
    await expect(page.getByRole("heading", { name: /What do you want to know/ })).toBeFocused();
    await expect(page.locator("#q-test")).toHaveAttribute("aria-pressed", "true");
    await expect(read).toBeHidden();
  });

const STEPS = [["#question", "Step 1 of 3: Your question"], ["#answer/test", "Step 2 of 3: The answer"], ["#ask/test", "Step 3 of 3: Ask your own"]] as const;
for (const width of [320, 345, 375])
  test(`the step is always named, and the bottom bar stays one row, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const check = async (name: string) => {
      await expect(page.getByText(name, { exact: true })).toBeInViewport({ ratio: 1 });
      const bar = await page.locator(".bar").boundingBox();
      expect(bar!.height, name).toBeLessThanOrEqual(84);
      const controls = await page.locator(".bar button:visible, .bar a:visible, .progress button").evaluateAll((all) => all.map((e) => ({ h: e.getBoundingClientRect().height, y: e.getBoundingClientRect().top, bar: !!e.closest(".bar") })));
      for (const c of controls) expect(c.h, name).toBeGreaterThanOrEqual(44);
      expect(new Set(controls.filter((c) => c.bar).map((c) => Math.round(c.y))).size, name).toBeLessThanOrEqual(1);
    };
    for (const [hash, name] of STEPS) { await page.goto("about:blank"); await page.goto(`./${hash}`); await check(name); }
    await page.locator("#t-0").click();
    await check(STEPS[2][1]);
    for (const id of ["#back", "#again", "#built"]) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
    await page.goto("about:blank"); await page.goto("./#answer/kept"); await page.locator("#back").click();
    await check(STEPS[0][1]);
  });

for (const [id, start] of [["test", /^The new page got 600 store visits\. The old one got 500\./], ["kept", /^No result is on file yet/], ["next", /^Send the team traffic and payouts\./], ["number", /^The pillow guide has two numbers\. \$36,000/]] as const)
  test(`the answer comes first and is all on the screen: ${id}`, async ({ page }) => {
    await page.setViewportSize({ width: 345, height: 740 });
    await page.locator(`#q-${id}`).click();
    const line = page.locator(".answer .cl"), bottom = (s: string) => page.locator(s).evaluate((e) => e.getBoundingClientRect().bottom);
    await expect(line).toHaveText(start);
    await expect(line).toBeInViewport({ ratio: 1 });
    expect(await bottom(".answer .cl")).toBeLessThanOrEqual(await page.locator(".bar").evaluate((e) => e.getBoundingClientRect().top));
    // What an AI would be given starts within a screen and a half.
    expect(await page.locator("#knowledge").evaluate((e) => e.getBoundingClientRect().top)).toBeLessThanOrEqual(1200);
    // Where it stops is in the open. How to work with the team isn't.
    await expect(page.locator(".claims:not(.answer):not(.team *)").getByText("Where it stops")).toBeVisible();
    await expect(page.getByText("When not to call us", { exact: true })).toBeHidden();
    if ((await line.getAttribute("aria-expanded")) === "false") await line.click();
    expect(await page.locator(".answer .open q").count()).toBeGreaterThan(0);
  });

test("the limit on fixing pages is in plain sight", async ({ page }) => {
  await question(page, "How do we pick a page to fix?");
  await expect(page.getByRole("button", { name: /It can't prove a new page is better\./ })).toBeVisible();
});

test("the questions without counts point to the one that has them", async ({ page }) => {
  for (const id of ["kept", "next", "number"]) {
    await page.goto("about:blank"); await page.goto(`./#answer/${id}`);
    await expect(page.getByRole("slider")).toHaveCount(0);
    await page.locator("#to-counts").click();
    await expect(page).toHaveURL(/#answer\/test$/);
    await expect(page.getByRole("slider")).toBeVisible();
    await expect(page.locator("#to-counts")).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`#answer/${id}$`));
    await expect(page.getByRole("slider")).toHaveCount(0);
  }
});

test("a reload, a copied address and a damaged one all match the step shown", async ({ page }) => {
  await question(page, "Which number is right?");
  await expect(page).toHaveURL(/#answer\/number$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which number is right?");
  await next(page).click();
  await page.reload();
  await expect(page).toHaveURL(/#ask\/number$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now ask your own.");
  await page.locator("#back").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which number is right?");
  for (const bad of ["#answer", "#answer/nonsense", "#ask/%E0%A4%A", "#nowhere", "#answer/"]) {
    await page.goto("about:blank"); await page.goto(`./${bad}`);
    await expect(page.locator("#hint")).toHaveText("Pick a question.");
    await expect(page).toHaveURL(/#question$/);
  }
  // An old address typed over a new one still reaches the first version.
  await page.evaluate(() => { location.hash = "#/work"; });
  await expect(page).toHaveURL(/first-version\/#\/work$/);
});

test("typed questions get the line that answers them, or a plain no", async ({ page }) => {
  await page.goto("about:blank"); await page.goto("./#ask/test");
  const ask = async (q: string) => { await page.getByLabel("Your question").fill(q); await page.keyboard.press("Enter"); return page.locator(".reply"); };
  for (const q of ["How many clicks does a fair test need?", "Is 300 clicks enough?"]) { const r = await ask(q); await expect(r).toContainText("Under 500 clicks, don't test."); await expect(r).toContainText("A 2024 slide said 200."); }
  const none = await ask("How long is each store's return window?");
  await expect(none).toContainText("Nobody wrote that down.");
  await expect(none).toContainText("Nobody wrote down the return windows.");
  await expect(none).not.toContainText("five working days");
});

/** Say less: one short sentence to a line, and every line fits a phone. Quoted documents and anything folded away may run on. */
test("nothing on the way through wraps on a phone, and nothing is heavier than a heading", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // The one exception: who made this and what it shows is a set sentence shared by three apps. It may take three lines, on the first step only.
  expect(await page.locator(".about").evaluate((e) => Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight)))).toBeLessThanOrEqual(3);
  const look = (at: string) => page.evaluate((where) => {
    const bad: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>("header p, header a, .progress button, main h1, main h2, main p, main label:not(.sr), main button, main summary, main .line, .bar button, .bar a, .hint")) {
      if (!e.innerText.trim() || !e.checkVisibility() || e.matches(".about, .about *")) continue;
      const style = getComputedStyle(e);
      if (Number(style.fontWeight) > (/^H\d$/.test(e.tagName) || e.matches(".brand, .big, .big *, .answer .line:first-child") ? 650 : 500)) bad.push(`${where} is heavy: ${e.innerText}`);
      if (e.querySelector(".line, .sr") || e.closest(".knowledge[open] > :not(summary)")) continue;
      const range = document.createRange();
      range.selectNodeContents(e);
      if (range.getBoundingClientRect().height > parseFloat(style.lineHeight) * 1.6) bad.push(`${where} wraps: ${e.innerText}`);
    }
    return bad;
  }, at);
  const bad = await look("start");
  for (const id of ["test", "kept", "next", "number"]) {
    await page.locator(`#q-${id}`).click();
    await page.locator("#team").click(); if (id === "test") await openTest(page);
    for (const x of id === "test" ? ["0", "20", "60", "100"] : [""]) { if (x) await page.getByRole("slider").fill(x); bad.push(...await look(`${id} ${x}`)); }
    await page.locator("#back").click();
  }
  await page.locator("#q-test").click(); await next(page).click();
  bad.push(...await look("ask"));
  for (const i of [0, 1, 2]) { await page.locator(`#t-${i}`).click(); bad.push(...await look(`asked ${i}`)); }
  expect(bad).toEqual([]);
});

/* ---------- the five replies, the starters and who made this ---------- */
const REPLIES = [
  ["answered", "How long does a page test take?", /^About two and a half weeks/],
  ["sources disagree", "How small is too small for a test?", /^Under 500 clicks/],
  ["known gap", "When does the return window close?", /^Nobody wrote that down\.$/],
  ["closest lines", "Why do requests get stuck?", /^I couldn't find that\.$/],
  ["no match", "What is the weather in Paris?", /^I couldn't find that\.$/],
] as const;
const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const typed = async (page: Page, q: string) => { await page.getByLabel("Your question").fill(q); await page.keyboard.press("Enter"); };

for (const [kind, q, start] of REPLIES)
  test(`what is shown, spoken and saved agree: ${kind}`, async ({ page }) => {
    await toEnd(page);
    await typed(page, q);
    await page.getByText("See what an AI would be given").click();
    const record = JSON.parse(await page.locator("#record").innerText()), reply = page.locator(".reply");
    await expect(reply.locator(".big")).toHaveText(start);
    expect(record.reply).toBe(kind);
    expect(squash((await page.locator("p[role=status]").textContent())!)).toBe(record.says);
    const shown = squash(await reply.innerText());
    for (const sentence of record.says.split(/(?<=[.?:]) (?=[A-Z])/)) expect(shown).toContain(sentence);
    expect(record.answer === null).toBe(!["answered", "sources disagree"].includes(kind));
    if (kind !== "known gap") expect(shown + record.says).not.toMatch(/nobody (has )?(wrote|written)/i);
    expect(await reply.locator("q").allInnerTexts()).toEqual((record.sources ?? record.closest?.lines ?? []).map((l: { quote: string }) => l.quote));
  });

for (const width of [320, 345, 390, 1280])
  test(`every reply fits and passes axe at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await toEnd(page);
    for (const [kind, q] of REPLIES) {
      await typed(page, q);
      await expect(page.locator(".reply .big")).toBeInViewport({ ratio: 1 });
      expect(await sideways(page), kind).toBeLessThanOrEqual(0);
      expect(await scan(page), kind).toEqual([]);
    }
  });

test("closest lines are headed as unsure, and a replaced one says so", async ({ page }) => {
  await toEnd(page);
  await typed(page, "Can I trust the 200 number?");
  const near = page.getByRole("list", { name: "These may not answer it." });
  await expect(near.getByRole("listitem").filter({ hasText: "A test needs at least 200 clicks." })).toContainText("A newer document replaced this: “Under 500 clicks I would not run it.");
  expect(await near.getByRole("listitem").count()).toBeLessThanOrEqual(3);
  await expect(page.locator(".reply")).toHaveClass(/none/);
});

test("nothing related still leaves a question that works, by keyboard", async ({ page }) => {
  await toEnd(page);
  await typed(page, "What is the weather in Paris?");
  await expect(page.locator(".reply")).toContainText('No document says "weather" or "paris".');
  await page.locator("#works").focus(); await page.keyboard.press("Enter");
  await expect(page.locator(".reply")).toContainText("Under 500 clicks, don't test.");
  await expect(page.getByLabel("Your question")).toHaveValue("How small is too small for a test?");
  // The button that was pressed is gone, so the keyboard has to land somewhere useful.
  await expect(page.getByLabel("Your question")).toBeFocused();
});

test("three of the four starters lead to an answer, and the other is called a gap first", async ({ page }) => {
  await expect(page.locator(".lane")).toHaveCount(4);
  const gaps: string[] = [];
  for (const id of await page.locator(".lane").evaluateAll((all) => all.map((e) => e.id))) {
    const lane = page.locator(`#${id}`), gap = await lane.locator(".gap").count();
    if (gap) { gaps.push(id); await expect(lane).toContainText("A gap: no result on file yet"); }
    await lane.click();
    const answer = expect(page.locator(".answer .cl"));
    await (gap ? answer : answer.not).toContainText("No result is on file");
    await page.locator("#back").click();
  }
  expect(gaps).toEqual(["q-kept"]);
});

for (const [width, height] of [[345, 647], [390, 844], [1280, 720]] as const)
  test(`the first screen says who made this, once, and the first question is still on it, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // It sits under the questions, so the top of a phone screen has room for the first one.
    const about = page.locator(".about");
    await expect(about).toHaveText("A demo by Jesse Liebman. It shows how to answer from sources, and admit the gaps. How I made it");
    await expect(page.getByRole("link", { name: "How I made it" })).toHaveAttribute("href", "https://jesseliebman.github.io/jesse-liebman-portfolio/case-studies/capability-atlas/");
    expect(await page.evaluate(() => document.querySelector(".lane")!.getBoundingClientRect().bottom <= document.querySelector(".bar")!.getBoundingClientRect().top)).toBe(true);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(about).toBeInViewport({ ratio: 1 });
    expect(await about.evaluate((e) => e.getBoundingClientRect().bottom - document.querySelector(".bar")!.getBoundingClientRect().top)).toBeLessThan(1);
    // Not in anything that is announced, and gone after the first step, so a screen reader meets it once.
    expect(await about.evaluate((e) => !!e.closest("[role=status], [aria-live]"))).toBe(false);
    await question(page);
    await expect(about).toBeHidden();
    await next(page).click();
    await expect(about).toBeHidden();
  });

/** People said there was too much to read. Every screen has a limit, counted in words somebody can see before they open anything. */
const words = (page: Page) => page.locator("main").evaluate((e: HTMLElement) => e.innerText.split(/\s+/).filter((w) => /\w/.test(w)).length);
test("no screen asks for more than a few seconds of reading", async ({ page }) => {
  const over: string[] = [], look = async (at: string, most: number) => { const n = await words(page); if (n > most) over.push(`${at}: ${n} words, over ${most}`); };
  const open = async (at: string) => { await page.goto("about:blank"); await page.goto(`./#${at}`); };
  await look("question", 60);
  for (const id of ["kept", "next", "number"]) { await open(`answer/${id}`); await expect(page.locator("main q:visible")).toHaveCount(0); await look(id, 80); }
  await open("answer/test"); await look("test", 80);
  for (const [id, most] of [["new-document", 80], ["new-facts", 80], ["new-conflict", 60], ["new-answers", 80], ["new-record", 80]] as const) { await open(id); await look(id, most); }
  expect(over).toEqual([]);
});
