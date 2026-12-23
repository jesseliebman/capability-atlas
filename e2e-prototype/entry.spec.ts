import { expect, test } from "@playwright/test";

// What the site serves, from the same build that gets deployed.
test("the front page is the new design", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle(/ · Capability Atlas$/);
  await expect(page.getByText(/^Step 1 of [56]$/)).toBeAttached();
  await expect(page.getByRole("button", { name: "Take the 3-step tour" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("the first version is still there, whole, at first-version/", async ({ page }) => {
  await page.goto("./first-version/");
  await expect(page).toHaveTitle(/Capability Atlas/);
  await expect(page.getByRole("link", { name: "Workbench" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Take the 3-step tour" })).toHaveCount(0);
});

test("old links to the first version's pages still open the right page", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("./#/c/delivery-slot-estimator");
  await expect(page).toHaveURL(/first-version\/#\/c\/delivery-slot-estimator$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Delivery slot estimator");
});
