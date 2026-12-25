import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
async function toPage(page: Page, pick = "gates") { await page.locator("#l-alerts").click(); await next(page).click(); await page.locator(`#c-${pick}`).click(); await next(page).click(); }
async function toMenu(page: Page, pick = "gates") { await toPage(page, pick); await next(page).click(); }
/** In the window, and not under the bar at the bottom. */
async function inSight(page: Page, what: Locator) {
  await expect(what).toBeInViewport({ ratio: 1 });
  expect(await what.evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector(".bar")!.getBoundingClientRect().top)).toBe(true);
}

test("somebody can finish, and every screen says what to do first", async ({ page }) => {
  await expect(page.locator("#hint")).toHaveText("Press a link."); await expect(next(page)).toBeHidden();
  await page.locator("#l-alerts").click(); await expect(page.locator("#row-alerts")).toContainText("The page is empty.");
  await next(page).click();
  await expect(page.locator("#hint")).toHaveText("Pick one."); await expect(next(page)).toBeHidden();
  await page.locator("#c-gates").click(); await expect(page.locator(".after")).toContainText("This one holds up.");
  await next(page).click(); await expect(page.locator("#part-not")).toContainText("Routes without ticket gates."); await expect(page.locator("#fix")).toHaveCount(0);
  await next(page).click(); await expect(page.locator("#hint")).toHaveText("Press one.");
  await page.locator("#m-forecast").click(); await expect(page.locator(".stop")).toContainText("Routes without ticket gates.");
  await expect(page.locator(".still")).toContainText("Nobody has a plan for keeping this up to date.");
  await expect(page.locator("#built")).toBeVisible();
  await page.locator("#again").click(); await expect(page.locator("#hint")).toHaveText("Press a link.");
});

for (const [pick, limit] of [["every", "Nothing listed."], ["most", "Some routes. It doesn't say which."]] as const)
  test(`a wrong choice follows you until it's fixed: ${pick}`, async ({ page }) => {
    await toMenu(page, pick);
    await page.locator("#m-forecast").click();
    await expect(page.locator(".stop")).toContainText(limit);
    await expect(page.locator(".still")).toContainText("still doesn't say where it stops working");
    await page.locator("#back").click(); await page.locator("#fix").click();
    await expect(page.locator("#part-not")).toContainText("Routes without ticket gates."); await expect(page.locator("#p-not")).toBeFocused();
    await next(page).click(); await expect(page.locator(".still")).not.toContainText("still doesn't say");
    // The browser's own Back must not bring the mistake back.
    for (let i = 0; i < 4; i++) await page.goBack();
    await expect(page.locator("#c-gates")).toHaveAttribute("aria-pressed", "true");
  });

test("a reload keeps the choice, and an address can't skip it", async ({ page }) => {
  await toPage(page, "most"); await page.reload();
  await expect(page.locator("#part-not")).toContainText("It doesn't say which.");
  for (const bad of ["#map", "#page/nonsense"]) {
    await page.goto("about:blank"); await page.goto(`./${bad}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Where does the crowd forecast work?"); await expect(page).toHaveURL(/#conflict$/);
  }
});

test("the whole path works by keyboard alone", async ({ page }) => {
  const press = async (id: string) => { await page.locator(id).focus(); await page.keyboard.press("Enter"); };
  await press("#l-signs"); await expect(page.locator("#l-signs")).toBeFocused();
  await press("#next"); await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await press("#c-every"); await expect(page.locator("#c-every")).toBeFocused(); await expect(page.locator('p[role="status"]')).toContainText("Somebody just got burned.");
  await press("#next"); await press("#fix"); await press("#next"); await press("#m-signs");
  await expect(page.locator(".stop")).toContainText("Sign tests");
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`whatever you press, the result is in sight, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const l of await page.locator(".old-page button").all()) { await l.click(); await inSight(page, page.locator(".inside")); }
    await next(page).click();
    for (const id of ["gates", "most", "every"]) { await page.locator(`#c-${id}`).click(); await inSight(page, page.locator(".after")); }
    await next(page).click();
    await inSight(page, page.locator("#fix"));
    for (const p of await page.locator(".parts .cl").all()) { await p.click(); await inSight(page, page.locator(".more")); }
    await next(page).click();
    for (const m of await page.locator(".map button").all()) { await m.click(); await inSight(page, page.locator(".stop")); }
  });

test("no screen is a wall of text", async ({ page }) => {
  const words = async () => (await page.locator("main").innerText()).split(/\s+/).filter(Boolean).length, seen: number[] = [];
  seen.push(await words()); await page.locator("#l-forecast").click(); await next(page).click();
  await page.locator("#c-every").click(); seen.push(await words()); await next(page).click();
  seen.push(await words()); await next(page).click(); seen.push(await words());
  for (const n of seen) expect(n, String(seen)).toBeLessThanOrEqual(75);
});

for (const width of [320, 375, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async (at: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), at).toEqual([]);
    };
    await page.locator("#l-forecast").click(); await check("links");
    await next(page).click(); await page.locator("#c-every").click(); await check("conflict");
    await next(page).click(); await page.locator("#p-not").click(); await check("page, wrong");
    await page.locator("#fix").click(); await check("page, fixed");
    await next(page).click(); await page.locator("#m-alerts").click(); await check("menu");
  });
