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
