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
  await page.locator("#f-test").click(); await expect(page.locator(".inside")).toContainText("Found it.");
  await next(page).click();
  await expect(page.locator("#hint")).toHaveText("Pick one."); await expect(next(page)).toBeHidden();
  await page.locator("#q-difference").click(); await expect(page.locator(".sorted li")).toHaveText([/notes from March|Survey/, /notes from March|Survey/]);
  await next(page).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Did it make a difference?");
  await page.locator("#p-test").click(); await expect(page.locator("#part-test")).toContainText("High. Stores were picked at random, and the gap was bigger than luck usually makes.");
  await next(page).click(); await expect(page.locator("#hint")).toHaveText("Find the answer.");
  await page.locator("#m-report").click(); await expect(page.locator(".stop")).toContainText("Try another question."); await expect(page.locator("#again")).toBeHidden();
  await page.locator("#m-survey").click(); await expect(page.locator(".stop")).toContainText("Right question.");
  await page.locator("#m-test").click(); await expect(page.locator(".stop")).toContainText("Yes. Randomly picked stores sold more with it.");
  await expect(page.locator(".changed > div")).toHaveText(["Before: notes from March 2 files opened.", "Now: Coupon test Under its question. 3 presses."]);
  await expect(page.locator(".still")).toContainText("Nobody has a plan to keep this current.");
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
    await page.locator("#back").click(); await page.locator("#q-difference").click(); await expect(page.locator(".after .big")).toHaveText("These two help.");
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
  const words = async () => (await page.locator("main").innerText()).split(/\s+/).filter(Boolean).length, seen: number[] = [];
  await page.locator("#f-test").click(); seen.push(await words()); await next(page).click();
  await page.locator("#q-difference").click(); seen.push(await words()); await next(page).click();
  seen.push(await words()); await page.locator("#p-survey").click(); const open = [await words()];
  await next(page).click(); seen.push(await words()); await page.locator("#m-report").click(); open.push(await words());
  // Leaves out the links to the other apps, which come after the end.
  await page.locator("#m-test").click(); open.push(await words() - await page.locator(".onward").evaluate((e) => (e as HTMLElement).innerText.split(/\s+/).filter(Boolean).length));
  await page.locator("#back").click(); await page.locator("#p-test").click(); open.push(await words());
  await page.locator("#back").click(); await page.locator("#q-working").click(); seen.push(await words());
  await next(page).click(); seen.push(await words()); await page.locator("#p-dashboard").click(); open.push(await words());
  for (const n of seen) expect(n, String(seen)).toBeLessThanOrEqual(75);
  // Opening something adds what you asked for, and not much else.
  for (const n of open) expect(n, String(open)).toBeLessThanOrEqual(95);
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

test("every screen says what really happened, and that the example is made up", async ({ page }) => {
  const real = async (words: string) => { await expect(page.locator(".did")).toContainText(words); await expect(page.locator(".made-up")).toContainText("Based on a real Confluence rebuild. The files shown are made up."); };
  await real("In my first week"); await page.locator("#f-report").click(); await next(page).click();
  await real("three questions"); await page.locator("#q-working").click(); await next(page).click();
  await real("what backs the answer"); await next(page).click();
  await real("rebuilt our Confluence");
});
