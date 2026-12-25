import { expect, test } from "@playwright/test";

// What the site serves, from the same build that gets deployed.
test("the front page is the menu", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle("The links · Capability Atlas");
  await expect(page.getByText(/^Step 1 of 4: The links$/)).toBeAttached();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("both earlier versions are still there, whole", async ({ page }) => {
  await page.goto("./second-version/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What do you want to know?");
  await page.goto("./first-version/");
  await expect(page.getByRole("link", { name: "Workbench" })).toBeVisible();
});

for (const [old, url, heading] of [
  ["#/c/delivery-slot-estimator", /first-version\/#\/c\/delivery-slot-estimator$/, "Delivery slot estimator"],
  ["#answer/number", /second-version\/#answer\/number$/, "Which number is right?"],
  ["#new-document", /second-version\/#new-document$/, /./],
] as const)
  test(`an old link still opens the right page: ${old}`, async ({ page }) => {
    await page.goto("about:blank");
    await page.goto(`./${old}`);
    await expect(page).toHaveURL(url);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  });
