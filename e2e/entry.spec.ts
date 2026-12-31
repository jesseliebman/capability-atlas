import { expect, test } from "@playwright/test";

// What the site serves, from the same build that gets deployed.
test("the front page is the menu", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle("Pile · Capability Atlas");
  await expect(page.getByText(/^Step 1 of 4: Pile$/)).toBeAttached();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

for (const [old, url, heading] of [
  ["second-version/", /capability-atlas-root$/, "Your team has the answer. Somewhere."],
  ["first-version/", /capability-atlas-root$/, "Your team has the answer. Somewhere."],
  ["first-version/#/c/delivery-slot-estimator", /capability-atlas-root$/, "Your team has the answer. Somewhere."],
  ["second-version/#answer/number", /capability-atlas-root$/, "Your team has the answer. Somewhere."],
  ["second-version/#ask/test", /\/#ask$/, "Ask it your own question."],
  ["second-version/#new-document", /\/#new-file$/, "A new file arrived."],
  ["#/c/delivery-slot-estimator", /capability-atlas-root#files$/, "Your team has the answer. Somewhere."],
  ["#answer/number", /capability-atlas-root#files$/, "Your team has the answer. Somewhere."],
  ["#ask/test", /\/#ask$/, "Ask it your own question."],
  ["#new-document", /\/#new-file$/, "A new file arrived."],
] as const)
  test(`an old link opens the one version there is: ${old}`, async ({ page, baseURL }) => {
    await page.goto(`./${old}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(page.url().replace(baseURL!, "capability-atlas-root").replace("capability-atlas-root#ask", "/#ask").replace("capability-atlas-root#new", "/#new")).toMatch(url);
  });

/** What a reader that doesn't run scripts gets, such as a search engine or an AI tool. */
for (const [path, heading, words] of [
  ["./", "Capability Atlas", "The files, people and numbers are made up."],
] as const)
  test(`says what it is without JavaScript: ${heading}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } }), page = await context.newPage();
    await page.goto(new URL(path, baseURL).href);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByRole("main")).toContainText(words);
    expect((await page.locator("body").boundingBox())!.width).toBeLessThanOrEqual(320);
    await context.close();
  });
for (const path of ["./", "./#ask"])
  test(`the app takes the place of its description: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.locator(".words")).toHaveCount(0);
  });
