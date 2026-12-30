import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
async function toPage(page: Page, q = "difference") { await page.locator("#f-report").click(); await next(page).click(); await page.locator(`#q-${q}`).click(); await next(page).click(); }
async function toMenu(page: Page) { await toPage(page); await next(page).click(); }
/** In the window, and not under the bar at the bottom. */
async function inSight(page: Page, what: Locator) {
  await expect(what).toBeInViewport({ ratio: 1 });
  expect(await what.evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector(".bar")!.getBoundingClientRect().top)).toBe(true);
}

test("somebody can finish, and every screen says what to do first", async ({ page }) => {
  await expect(page.locator("#hint")).toHaveText("Open a file."); await expect(next(page)).toBeHidden();
  await page.locator("#f-report").click(); await expect(page.locator(".inside")).toContainText("Not this one.");
  await page.locator("#f-survey").click(); await expect(page.locator(".inside")).toContainText("Nobody asked about the coupon.");
  // The pile says which file it is. The answer waits for the menu.
  await page.locator("#f-test").click(); await expect(page.locator(".inside")).toContainText("This is the right file."); await expect(page.locator("main")).not.toContainText(/sold more|outsold/);
  await next(page).click();
  await expect(page.locator("#hint")).toHaveText("Pick one."); await expect(next(page)).toBeHidden();
  await page.locator("#q-difference").click(); await expect(page.locator(".sorted li")).toHaveText([/notes from March|Survey/, /notes from March|Survey/]);
  await expect(page.locator(".after")).toContainText("Both are about whether something made a difference. Only the coupon test answers this question.");
  await next(page).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Did it make a difference?");
  await page.locator("#p-test").click(); await expect(page.locator("#part-test")).toContainText("High. Stores were picked at random, and the gap was bigger than luck usually makes.");
  await next(page).click(); await expect(page.locator("#hint")).toHaveText("Find the answer.");
  await page.locator("#m-report").click(); await expect(page.locator(".stop")).toContainText("Try another question."); await expect(page.locator("#again")).toBeHidden();
  await page.locator("#m-survey").click(); await expect(page.locator(".stop")).toContainText("Right question.");
  await page.locator("#m-test").click(); await expect(page.locator(".stop")).toContainText("Yes. Randomly picked stores sold more with it.");
  await expect(page.locator(".changed > div")).toHaveText(["Before: notes from March 3 files opened.", "Now: Coupon test Under its question. 3 presses."]);
  await expect(page.locator(".source")).toHaveText("We picked stores at random. The ones with the coupon outsold the rest.The testing lead, March 27, 2026. Made up for this demo.");
  await expect(page.locator(".still").first()).toBeHidden(); await page.locator("#gap-s").click(); await expect(page.locator(".still").first()).toBeVisible();
  await expect(page.locator(".still")).toHaveText(["Nobody has a plan to keep this current.", "What I'd do next: Give each item an owner and a check-by date, and mark it when the date passes."]);
  await expect(page.locator("#built")).toBeVisible();
  await page.locator("#again").click(); await expect(page.locator("#hint")).toHaveText("Open a file."); await expect(page.locator(".seen")).toHaveCount(0);
});

for (const [files, says] of [[["report"], "You didn't find it."], [["test"], "You got lucky."]] as const)
  test(`the end is honest about the hunt: ${files.join()}`, async ({ page }) => {
    for (const f of files) await page.locator(`#f-${f}`).click();
    await next(page).click(); await page.locator("#q-next").click(); await next(page).click(); await next(page).click();
    await page.locator("#m-test").click(); await expect(page.locator(".stop")).toContainText(says); await expect(page.locator(".stop")).toContainText("Under its question. 1 press.");
  });

for (const [q, name] of [["working", "Sales dashboard"], ["next", "Sales forecast"]] as const)
  test(`the wrong question shows what it costs, and there is a way back: ${q}`, async ({ page }) => {
    await page.locator("#f-report").click(); await next(page).click();
    await expect(page.locator(".asked")).toContainText("Did the coupon bring in sales?");
    await page.locator(`#q-${q}`).click(); await expect(page.locator(".after")).toContainText("not with the coupon"); await expect(page.locator(".after")).toContainText(name);
    await expect(page.locator('p[role="status"]')).toContainText("not with the coupon");
    await next(page).click(); await expect(page.locator(".off")).toHaveText("Neither covers the coupon. Go back to pick again.");
    await page.locator("#back").click(); await page.locator("#q-difference").click(); await expect(page.locator(".after .big")).toHaveText("Both are about whether something made a difference.");
    await next(page).click(); await expect(page.locator(".off")).toHaveCount(0);
  });

test("a visit that starts from a link isn't told about a hunt it never made", async ({ page }) => {
  await page.goto("about:blank"); await page.goto("./#menu/difference");
  await page.locator("#m-test").click(); await expect(page.locator(".changed > div").first()).toHaveText("Before: notes from March One of 6 files.");
  await page.locator("#back").click(); await page.locator("#back").click(); await page.locator("#back").click();
  await expect(page.locator(".seen")).toHaveCount(0); await expect(next(page)).toBeVisible();
});

for (const [q, names] of [["working", ["Weekly sales report", "Sales dashboard"]], ["difference", ["Customer survey", "Coupon test"]], ["next", ["Sales forecast", "Budget planner"]]] as const)
  test(`the new page answers the question you picked: ${q}`, async ({ page }) => {
    await toPage(page, q); await expect(page.locator(".parts strong")).toHaveText([...names]);
    // Going back and picking another question changes the page, and the browser's own Back doesn't undo it.
    await page.locator("#back").click(); await page.locator("#q-next").click(); await next(page).click();
    await expect(page.locator(".parts strong")).toHaveText(["Sales forecast", "Budget planner"]);
    for (let i = 0; i < 3; i++) await page.goBack();
    await expect(page.locator("#q-next")).toHaveAttribute("aria-pressed", "true");
  });

test("a reload keeps the question, and an address can't skip it", async ({ page }) => {
  await toPage(page, "next"); await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What should we do next?");
  for (const bad of ["#menu", "#page/nonsense", "#page/stores"]) {
    await page.goto("about:blank"); await page.goto(`./${bad}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start with what people ask."); await expect(page).toHaveURL(/#sort$/);
  }
});

test("the whole path works by keyboard alone", async ({ page }) => {
  const press = async (id: string) => { await page.locator(id).focus(); await page.keyboard.press("Enter"); };
  const said = page.locator('p[role="status"]');
  await press("#f-dashboard"); await expect(page.locator("#f-dashboard")).toBeFocused(); await expect(said).toContainText("Not this one.");
  await press("#next"); await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await press("#q-difference"); await expect(page.locator("#q-difference")).toBeFocused(); await expect(said).toContainText("Customer survey and Coupon test");
  await press("#next"); await press("#p-test"); await expect(page.locator("#p-test")).toBeFocused();
  await press("#next"); await press("#m-test"); await expect(said).toContainText("Yes. Randomly picked stores sold more"); await expect(said).toContainText("Before: notes from March.");
});

for (const [width, height] of [[1280, 720], [390, 844], [375, 667]] as const)
  test(`whatever you press, the result is in sight, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const f of await page.locator(".pile button").all()) { await f.click(); await inSight(page, page.locator(".inside")); }
    await next(page).click();
    for (const q of await page.locator(".tries button").all()) { await q.click(); await inSight(page, page.locator(".after")); }
    await next(page).click();
    for (const p of await page.locator(".parts .cl").all()) { await p.click(); await inSight(page, page.locator(".more")); }
    await next(page).click();
    for (const m of await page.locator(".menu button").all()) { await m.click(); await inSight(page, page.locator(".stop")); }
  });

test("no screen is a wall of text", async ({ page }) => {
  const count = (e: Element) => (e as HTMLElement).innerText.split(/\s+/).filter(Boolean).length;
  // The links to the side paths are counted by themselves, at the end.
  const words = async () => (await page.locator("main").innerText()).split(/\s+/).filter(Boolean).length - (await page.locator(".extra").count() ? await page.locator(".extra").evaluate(count) : 0), seen: number[] = [];
  await page.locator("#f-test").click(); seen.push(await words()); await next(page).click();
  await page.locator("#q-difference").click(); seen.push(await words()); await next(page).click();
  seen.push(await words()); await page.locator("#p-survey").click(); const open = [await words()];
  await next(page).click(); seen.push(await words()); await page.locator("#m-report").click(); const pressed = await words();
  // The answer brings its line, its limits and who to ask. So does anything pressed on the menu. Those two have caps of their own.
  // Leaves out the links to the other apps, which come after the end.
  await page.locator("#m-test").click(); const found = await words() - await page.locator(".onward").evaluate(count);
  await page.locator("#back").click(); await page.locator("#p-test").click(); open.push(await words());
  await page.locator("#back").click(); await page.locator("#q-working").click(); seen.push(await words());
  await next(page).click(); seen.push(await words()); await page.locator("#p-dashboard").click(); open.push(await words());
  for (const n of seen) expect(n, String(seen)).toBeLessThanOrEqual(75);
  // Opening something adds what you asked for, and not much else.
  for (const n of open) expect(n, String(open)).toBeLessThanOrEqual(95);
  expect(pressed).toBeLessThanOrEqual(105); expect(found).toBeLessThanOrEqual(155);
});

for (const width of [320, 375, 390, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async (at: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), at).toEqual([]);
    };
    await page.locator("#f-report").click(); await check("pile, not it"); await page.locator("#f-test").click(); await check("pile, found");
    await next(page).click(); await page.locator("#q-next").click(); await check("question");
    await next(page).click(); for (const p of ["forecast", "planner"]) { await page.locator(`#p-${p}`).click(); await check(p); }
    await next(page).click(); await page.locator("#m-report").click(); await check("menu, not it"); await page.locator("#m-test").click(); await check("menu, found");
  });

for (const [id, name, trust, limit, who] of [["report", "Weekly sales report", "High. It's a count.", "Online sales aren't in it.", "The reporting lead."], ["survey", "Customer survey", "Some. Only some customers answered.", "It's what people say, not what they did.", "The research lead."], ["planner", "Budget planner", "None yet. Nobody has built it.", "You can't use it yet.", "The planning lead."], ["test", "Coupon test", "High. Stores were picked at random", "It only covers that one coupon.", "The testing lead."]] as const)
  test(`pressing something on the menu says how far to trust it, where it stops and who to ask: ${name}`, async ({ page }) => {
    await toMenu(page); await page.locator(`#m-${id}`).click();
    const facts = page.locator(".stop .more > div"), said = page.locator('p[role="status"]');
    await expect(facts).toHaveCount(3);
    for (const [i, [ask, say]] of ([["Can I trust it?", trust], ["Where does it stop?", limit], ["Who do I ask?", who]] as const).entries()) { await expect(facts.nth(i)).toContainText(ask); await expect(facts.nth(i)).toContainText(say); await expect(said).toContainText(say); }
  });

for (const [name, url, heading] of [["Ask it your own question", /#ask$/, "Ask it your own question."], ["See a new file fill a gap", /#new-file$/, "A new file arrived."]] as const)
  test(`the menu leads to a side path in the same app, and every way back returns: ${name}`, async ({ page }) => {
    await toMenu(page); const menu = page.getByRole("heading", { name: "Now anyone can find it." }), steps = page.locator(".progress button");
    const away = async () => { await page.getByRole("link", { name }).click(); await expect(page).toHaveURL(url); await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading); await expect(page.getByRole("heading", { level: 1 })).toBeFocused(); };
    // The same four steps stay at the top. None is the current one, and each still works.
    await away(); await expect(steps).toHaveText([/Pile/, /Question/, /Answer/, /Menu/]); await expect(page.locator("[aria-current]")).toHaveCount(0); await expect(page.locator(".made-up")).toHaveText("A problem I've seen. The files are made up.");
    await page.goBack(); await expect(menu).toBeVisible();
    await away(); await page.locator("#back").click(); await expect(menu).toBeVisible();
    await away(); await steps.nth(3).click(); await expect(menu).toBeVisible();
  });

test("both side paths, start to finish: a gap, the file that fills it, and the menu with it on", async ({ page }) => {
  await toMenu(page); await page.locator("#to-ask").click(); await expect(page.locator("#hint")).toHaveText("Press a question.");
  await page.locator("#t-0").click(); await expect(page.locator(".reply")).toContainText("The customer survey can help.");
  await page.locator("#t-2").click(); await expect(page.locator(".reply")).toContainText("Nothing here covers that."); await expect(page.locator(".reply")).toContainText("Online sales aren't in it.");
  await next(page).click(); await expect(page.locator("#hint")).toHaveText("Decide on both."); await expect(page.locator(".judged")).toHaveCount(0);
  await page.locator("#keep-count").click(); await expect(page.locator(".again")).toHaveCount(0); await page.locator("#keep-coupon").click();
  await expect(page.locator(".judged")).toHaveText(["Good call.", "Now the menu says no."]);
  await page.locator("#drop-coupon").click(); await expect(page.locator(".judged").nth(1)).toHaveText("A fair test beats one flat week."); await expect(page.locator(".again .changed > div")).toHaveText(["Before: Nothing here covers that.", "Now: We had 1,240 online orders last week."]); await expect(page.locator(".again")).toContainText("High.");
  await next(page).click(); await expect(page.locator(".menu button")).toHaveCount(7); await page.locator("#m-online").click(); await expect(page.locator(".stop")).toContainText("We had 1,240 online orders last week.");
  // A reload keeps it, and the question box knows about it too.
  await page.reload(); await expect(page.locator("#m-online")).toBeVisible();
  await page.locator("#to-ask").click(); await page.locator("#t-2").click(); await expect(page.locator(".reply")).toContainText("We had 1,240 online orders last week.");
  await next(page).click(); await page.locator("#m-test").click(); await page.locator("#again").click();
  await toMenu(page); await expect(page.locator("#m-online")).toHaveCount(0);
});

test("a new file nobody believes changes nothing, and taking it back takes it off the menu", async ({ page }) => {
  await page.goto("./#new-file"); await page.locator("#keep-count").click(); await page.locator("#drop-coupon").click(); await next(page).click(); await page.locator("#m-online").click();
  await page.locator("#to-new-file").click(); await page.locator("#drop-count").click(); await expect(page.locator(".again .changed > div").nth(1)).toHaveText("Now: Nothing here covers that.");
  await next(page).click(); await expect(page.locator(".menu button")).toHaveCount(6); await expect(page.locator(".stop")).toHaveCount(0);
});

test("two sources disagree about the coupon, and the menu says which one won, after a reload too", async ({ page }) => {
  await page.goto("./#new-file"); const row = page.locator("#fact-coupon");
  await expect(row).toContainText("The coupon didn't work."); await expect(row).toContainText("Online orders were flat the week it ran."); await expect(row).toContainText("But the menu says: Yes. Randomly picked stores sold more with it.");
  await page.locator("#keep-count").click(); await page.locator("#keep-coupon").click(); await next(page).click(); await page.locator("#m-test").click();
  const stop = page.locator(".stop"); await expect(stop).toContainText("No. Online orders were flat the week it ran."); await expect(stop).toContainText("A fair test said yes. You believed the new file instead."); await expect(stop).toContainText("Not much."); await expect(page.locator('p[role="status"]')).toContainText("A fair test said yes.");
  await page.reload(); await page.locator("#m-test").click(); await expect(stop).toContainText("No. Online orders");
  await page.locator("#to-new-file").click(); await page.locator("#drop-coupon").click(); await next(page).click(); await page.locator("#m-test").click();
  await expect(stop).toContainText("Yes. Randomly picked stores sold more with it."); await expect(stop).toContainText("A new file disagreed. All it had was one flat week, so you kept the test.");
});

for (const width of [320, 345, 1280])
  test(`the menu opens as data for an AI, keeps up with the menu and saves as a file, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 }); await page.goto("./#menu/difference+yn"); const data = page.locator(".machine pre");
    await expect(data).toBeHidden(); await page.locator("#machine").focus(); await page.keyboard.press("Enter"); await expect(data).toBeVisible(); await expect(data).toBeInViewport();
    await expect(data).toContainText("Online sales"); await expect(data).toContainText("you kept the test"); await expect(page.locator(".machine")).toContainText("No AI is connected.");
    // Pressing something above it doesn't close it.
    await page.locator("#m-test").click(); await expect(data).toBeVisible();
    // The bar at the bottom stays put, so a line half under it would measure as too small to press.
    await page.locator("#gap-s").evaluate((e) => e.scrollIntoView({ block: "center" }));
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze(); expect(violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
    expect(file.suggestedFilename()).toBe("capability-atlas-menu.json"); expect(JSON.parse(readFileSync(await file.path(), "utf8")).menu).toHaveLength(3);
  });

for (const width of [320, 345, 390, 768, 1280])
  test(`every button at the end of the menu is one line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 }); await toMenu(page); await page.locator("#m-test").click();
    const lines = await page.locator(".go strong").evaluateAll((all) => all.map((e) => [e.textContent, Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))]));
    expect(lines).toHaveLength(5); for (const [name, n] of lines) expect(n, String(name)).toBe(1);
  });

test("a typed question gets a reply by keyboard, is read out, and stays out of the address", async ({ page }) => {
  await page.goto("./#ask"); await page.getByLabel("Your question").fill("did the coupon work?"); await page.keyboard.press("Enter");
  await expect(page.locator(".reply")).toContainText("Yes. Randomly picked stores sold more with it."); await expect(page.locator('p[role="status"]')).toContainText("Yes."); await expect(page.locator("#q")).toBeFocused(); await expect(page).toHaveURL(/#ask$/);
  await page.getByLabel("Your question").fill("<b>weather</b>"); await page.keyboard.press("Enter"); await expect(page.locator(".reply")).toContainText("I couldn't find that.");
  await page.locator("#t-1").click(); await expect(page).toHaveURL(/#ask\/2$/); await page.reload(); await expect(page.locator(".reply")).toContainText("Nobody has tested that.");
});

test("a question nothing covers says so and who to ask, on the screen and out loud, with no trust rating", async ({ page }) => {
  await page.goto("./#ask"); const said = page.locator('p[role="status"]');
  for (const [q, headline, why, who] of [["Was the coupon profitable?", "Nothing here covers that.", "The coupon test only shows whether the coupon brought in sales.", "The testing lead."], ["Did the second coupon bring in sales?", "Nobody has tested that.", "The coupon test only covers one coupon.", "The testing lead."], ["What did customers say about the coupon?", "Nothing here covers that.", "The customer survey didn't ask about the coupon.", "The research lead."], ["Did the coupon work in Ohio?", "I couldn't find that.", "The coupon test only shows whether the coupon brought in sales.", ""]] as const) {
    await page.getByLabel("Your question").fill(q); await page.keyboard.press("Enter");
    await expect(page.locator(".reply")).toHaveText(`${headline}${why}${who && `Who do I ask? ${who}`}`); await expect(said).toHaveText(`${headline} ${why}${who && ` Who do I ask? ${who}`}`);
  }
});

for (const at of ["#ask", "#new-file"])
  test(`somebody who comes straight to a side path can get to the menu: ${at}`, async ({ page }) => {
    await page.goto(`./${at}`); await expect(page.locator(".progress button:enabled")).toHaveCount(1);
    await page.locator("#back").click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Now anyone can find it."); await page.reload(); await expect(page.locator(".menu")).toBeVisible();
  });

for (const width of [320, 345, 390, 1280])
  test(`the side paths fit, pass axe and show what a press changed, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const check = async (at: string, most = 150) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
      // The links at the end aren't counted on the menu, the same as in "no screen is a wall of text".
      const links = (await page.locator(".extra, .onward").allInnerTexts()).join(" ").split(/\s+/).filter(Boolean).length;
      expect((await page.locator("main").innerText()).split(/\s+/).length - links, at).toBeLessThanOrEqual(most);
      // Measured from the end of the page, so the bar at the bottom covers nothing.
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), at).toEqual([]);
    };
    await page.goto("./#ask"); await check("ask");
    for (const t of [0, 1, 2]) { await page.locator(`#t-${t}`).click(); await expect(page.locator(".reply .big")).toBeInViewport({ ratio: 1 }); await check(`ask ${t}`); }
    await next(page).click(); await check("new file"); await page.locator("#keep-count").click(); await page.locator("#keep-coupon").click(); await expect(page.locator(".again h2")).toBeInViewport({ ratio: 1 }); await check("file believed"); await next(page).click(); await page.locator("#m-test").click(); await check("menu, file believed", 180); await page.locator("#to-new-file").click();
    await page.locator("#drop-coupon").click(); await check("test kept"); await next(page).click(); await page.locator("#m-online").click(); await check("menu with it on");
  });

test("the top of a phone screen is the name, one line and the steps", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  for (const at of ["./", "./#ask", "./#new-file"]) {
    await page.goto("about:blank"); await page.goto(at);
    expect(await page.getByRole("heading", { level: 1 }).evaluate((e) => e.getBoundingClientRect().top), at).toBeLessThanOrEqual(155);
    expect(await page.locator(".made-up").evaluate((e) => Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight))), at).toBe(1);
  }
});

test("every screen says what the problem is or what I did about it, and that the example is made up", async ({ page }) => {
  const says = async (words: string) => { await expect(page.locator(".did")).toHaveText(`What I did: ${words}`); await expect(page.locator(".made-up")).toContainText("A problem I've seen. The files are made up."); };
  await says("I built this around a problem I've seen: teams whose work nobody could find in one place."); await page.locator("#f-report").click(); await next(page).click();
  await says("People had questions. The team had a list of links. So I started with the questions."); await page.locator("#q-working").click(); await next(page).click();
  await says("For each thing, I say how ready it is and what backs the answer."); await next(page).click();
  await says("I put everything in one place, under the questions people ask.");
});

test("the last screen is short on a phone, and the bar doesn't repeat the header", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  const tall = () => page.evaluate(() => document.documentElement.scrollHeight);
  await expect(page.locator(".count")).toBeHidden();
  await toMenu(page); await page.evaluate(() => document.fonts.ready);
  expect(await tall()).toBeLessThanOrEqual(1060);
  await page.locator("#m-test").click();
  expect(await tall()).toBeLessThanOrEqual(1950);
  // The ratings stay in the open. Only what's still missing is folded.
  await expect(page.locator(".stop .more")).toBeVisible();
  await expect(page.locator("#built")).toHaveText("How I made it");
});

test("the links to the other two apps are one line on a phone", async ({ page }) => {
  await page.goto("about:blank"); await page.goto("./#menu/difference"); await page.locator("#m-test").click();
  await expect(page.locator(".onward .go")).toHaveText(["QueryForge", "ProductFoundry"]);
  for (const width of [345, 320]) { await page.setViewportSize({ width, height: 740 }); for (const a of await page.locator(".onward .go").all()) expect(await a.evaluate((e) => [e.clientHeight <= 56, e.scrollWidth <= e.clientWidth + 1])).toEqual([true, true]); }
});

/** What a phone screen says in a size or a typeface it shouldn't. */
const oddType = (page: Page) => page.evaluate(() => {
  const out = new Set<string>(), words = document.createTreeWalker(document.querySelector("#app")!, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const e = words.currentNode.parentElement!;
    if (!words.currentNode.textContent!.trim() || !e.checkVisibility() || e.closest(".sr")) continue;
    const { fontSize, fontStyle } = getComputedStyle(e), sizes = e.closest(".top, .path") ? ["15px", "20px"] : ["15px", "16px", "17px", "19px", "23px"];
    if (!sizes.includes(fontSize) || fontStyle !== "normal" || (e.closest("h1") && fontSize !== "23px")) out.add(`${fontSize} ${fontStyle}: ${e.textContent!.trim().slice(0, 40)}`);
  }
  return [...out];
});

test("a phone reads in a few sizes on every screen, and nothing is under 15px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const press of ["", "#f-report", "#f-test", "#next", "#q-difference", "#next", "#p-test", "#next", "#m-report", "#m-test"]) {
    if (press) await page.locator(press).click();
    expect(await oddType(page), press).toEqual([]);
  }
  for (const press of ["#to-ask", "#t-0", "#next", "#keep-count", "#drop-coupon"]) {
    await page.locator(press).click(); expect(await oddType(page), press).toEqual([]);
  }
});

/** How many lines the words of the first match take. */
const lines = (at: Locator) => at.first().evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); let n = 0, end = -1e9; for (const b of [...r.getClientRects()].filter((x) => x.width > 1).sort((x, y) => x.top - y.top)) { if ((b.top + b.bottom) / 2 > end) { n += 1; end = b.bottom; } } return n; });
test("what fits on one line of a phone stays on one line", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  const h1 = page.locator("h1");
  for (const press of ["#f-report", "#f-test", "#next", "#q-difference", "#next", "#p-test", "#next"]) await page.locator(press).click();
  await expect(h1).toHaveText("Now anyone can find it."); expect(await lines(h1)).toBe(1);
  for (const name of ["Weekly sales report", "Customer survey", "Coupon test"]) expect(await lines(page.locator(".menu strong", { hasText: name })), name).toBe(1);
  for (const b of await page.locator(".bar :is(button, a):visible, .go strong").all()) expect(await lines(b), (await b.textContent())!).toBe(1);
});

for (const width of [320, 345, 1280])
  test(`a new file reads as two cards, with every label and button on one line, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 }); await page.goto("./#new-file"); await expect(page.locator(".arrival li")).toHaveCount(2); await page.evaluate(() => document.fonts.ready);
    const tall = await page.locator(".arrival :is(.from > *, .behind span, .against b, .decide button)").evaluateAll((all) => all.filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 2; }).map((e) => e.textContent));
    expect(tall).toEqual([]);
  });

for (const width of [345, 1440]) test(`each question and each fact has its picture on a phone only, at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 740 });
  await toMenu(page); await page.locator("#m-test").click();
  for (const [where, n] of [[".menu h2", 3], [".stop .more dt", 3]] as const) { const pics = page.locator(`${where} .mini`); await expect(pics).toHaveCount(n); for (const p of await pics.all()) await expect(p).toBeVisible({ visible: width < 481 }); }
});
