import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });

test("choosing a lane changes the answer and the record behind it", async ({ page }) => {
  await page.getByRole("button", { name: "Which page should we fix next?" }).click();
  await expect(page.getByRole("heading", { name: /What each page earns per visitor/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What it became: fix-next read" })).toBeVisible();
});

test("detail and sources open on request and stay closed until then", async ({ page }) => {
  await expect(page.getByText("Flip a coin for every reader, agree").first()).toBeHidden();
  await page.getByRole("button", { name: "Full detail" }).click();
  await expect(page.getByText("Flip a coin for every reader, agree").first()).toBeVisible();
  await page.getByRole("button", { name: "Show sources" }).click();
  await page.getByRole("button", { name: /Source for: Pages that get fewer than 500/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("Under 500 clicks I would not run it");
  await expect(page.getByRole("dialog")).toContainText("Two sources disagreed");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Source for: Pages that get fewer than 500/ }).first()).toBeFocused();
});

test("the walkthrough reads the test honestly when the gap closes", async ({ page }) => {
  const held = page.getByLabel("What if a different number were going anyway?");
  await held.fill("570");
  await expect(page.getByText("Too close to call.")).toBeVisible();
  await held.fill("700");
  await expect(page.getByText("The new page did worse than the old one.")).toBeVisible();
  await held.fill("400");
  await expect(page.getByText("The new page earned about 200 of the 600.")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the transcript" }).fill("coin puts");
  await expect(page.getByText("1 of 5 steps mention it")).toBeVisible();
  await expect(page.getByRole("button", { name: /Flip a coin for each one/ })).toHaveAttribute("aria-current", "step");
});

test("the planner says no as readily as yes", async ({ page }) => {
  await expect(page.getByText("Test it.", { exact: true })).toBeVisible();
  await page.getByLabel("Visitors to the page each week").fill("500");
  await expect(page.getByText("Don't test this one.")).toBeVisible();
});

test("the question box quotes its source, or says nobody wrote it down", async ({ page }) => {
  await page.getByLabel("Your question").fill("How small is too small for a test?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".reply")).toContainText("Goodbye interview with the head of page testing");
  await page.getByRole("button", { name: "Who should we hire next?" }).click();
  await expect(page.locator(".reply")).toContainText("Nobody here has written that down.");
});

test("one record, three readings, by keyboard", async ({ page }) => {
  await page.getByRole("button", { name: "As a machine reads it" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "As a machine reads it" })).toBeFocused();
  expect(JSON.parse(await page.locator(".behind pre").innerText()).claims).toHaveLength(6);
  await page.getByRole("button", { name: "As a record" }).click();
  await page.getByRole("button", { name: /When not to call us/ }).click();
  await expect(page.locator(".scrap.on")).toHaveCount(1);
});

for (const width of [320, 375, 768, 1024, 1440])
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.getByRole("button", { name: "Show sources" }).click();
    await page.getByRole("button", { name: "Full detail" }).click();
    await page.getByRole("button", { name: "As a record" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => !e.closest(".bend, .sr, .skip") && e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className))).toEqual([]);
  });

test("no automated accessibility violations with everything open", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);
  expect(await scan()).toEqual([]);
  await page.getByRole("button", { name: "Full detail" }).click();
  await page.getByRole("button", { name: "Show sources" }).click();
  await page.getByLabel("Visitors to the page each week").fill("500");
  await page.getByRole("button", { name: "As a machine reads it" }).click();
  expect(await scan()).toEqual([]);
  await page.getByRole("button", { name: /^Source for:/ }).first().click();
  expect(await scan()).toEqual([]);
});
