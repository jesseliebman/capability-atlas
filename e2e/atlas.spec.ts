import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Real-browser tests of the production build. They cover what the jsdom tests cannot:
 * real keyboard events and focus, computed colour contrast, reflow at phone widths,
 * file downloads, browser history, and the absence of network requests.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const setRole = async (page: Page, value: "author" | "reviewer" | "admin") => page.locator("#role").selectOption(value);
const status = (page: Page) => page.locator(".badge.status");

/** Presses Enter on a focused control, to prove it is operable without a mouse. */
async function activate(page: Page, name: string | RegExp) {
  const b = page.getByRole("button", { name });
  await b.focus();
  await expect(b).toBeFocused();
  await page.keyboard.press("Enter");
}

test.describe("keyboard and focus", () => {
  test("the skip link is the first tab stop and moves focus to main without changing the route", async ({ page }) => {
    await page.goto("./");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    expect(new URL(page.url()).hash).toBe("");
  });

  test("focus ring is visible on interactive controls", async ({ page }) => {
    await page.goto("./");
    await page.getByLabel("Search capabilities").focus();
    const outline = await page.getByLabel("Search capabilities").evaluate((e) => getComputedStyle(e).outlineStyle + " " + parseFloat(getComputedStyle(e).outlineWidth));
    expect(outline).toMatch(/solid [2-9]/);
  });

  test("typing in search keeps focus and narrows the list; filters keep focus after re-render", async ({ page }) => {
    await page.goto("./");
    const search = page.getByLabel("Search capabilities");
    await search.click();
    await page.keyboard.type("rate");
    await expect(search).toBeFocused();
    await expect(page.locator(".count")).toHaveText("2 of 13 capabilities");
    await search.fill("");
    const stable = page.getByLabel(/^Stable/);
    await stable.focus();
    await page.keyboard.press("Space");
    await expect(stable).toBeChecked();
    await expect(stable).toBeFocused();
    await expect(page.locator(".count")).toHaveText("7 of 13 capabilities");
  });

  test("each view change moves focus to the heading and sets the page title", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: "Gaps" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page).toHaveTitle("Gaps · Capability Atlas");
  });
});

test.describe("the publishing journey, in a real browser", () => {
  test("discover, try the widget, author, reject, approve, publish, find it, export it", async ({ page }) => {
    // Discover and try the sample
    await page.goto("./");
    await page.getByLabel("Search capabilities").fill("delivery");
    await page.getByRole("link", { name: "Delivery slot estimator" }).click();
    await expect(page).toHaveURL(/#\/c\/delivery-slot-estimator$/);
    await expect(page.locator(".widget-out")).toContainText("Wednesday");
    await page.getByLabel("Delivery zone").selectOption("Rural");
    await expect(page.locator(".widget-out")).toContainText("Friday");
    const hour = page.getByLabel(/Order hour/);
    await hour.fill("25");
    await expect(page.getByText(/must be 23 or less/)).toBeVisible();
    await expect(hour).toHaveAttribute("aria-invalid", "true");
    await hour.fill("9");
    await expect(hour).not.toHaveAttribute("aria-invalid", "true");

    // Author a new capability; checks start failing and submit is blocked with a reason
    await page.getByRole("link", { name: "Workbench" }).click();
    await page.getByRole("button", { name: "New capability from template" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "New capability" })).toBeVisible();
    const submit = page.getByRole("button", { name: "Submit for review" });
    await expect(submit).toBeDisabled();
    await expect(page.getByText(/readiness checks? fail/)).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill("Label printing");
    await page.getByLabel("Summary").fill("Prints packing labels for every order, in the size the packers asked for.");
    await page.getByLabel("What it does").fill("Takes an order and returns a printable label with the address, the order number and the delivery day for the driver.");
    await page.getByLabel("Store operations").check();
    await page.getByLabel("Not for", { exact: true }).fill("Printing receipts");
    await page.getByLabel("How to engage").fill("Ask in #delivery-help for a printer profile.\nPrint a test label and check it with a packer.");
    await page.getByLabel("Service level").fill("Questions are answered within one working day.");
    await page.getByLabel("Limits").fill("Labels are 4 by 6 inches only.");
    await page.getByLabel("Owning team").fill("Delivery Platform team");
    await page.getByLabel("Contact").fill("alex");
    await expect(page.locator(".checks").getByText(/Contact must be a team email/)).toBeVisible();
    await expect(submit).toBeDisabled();
    await page.getByLabel("Contact").fill("#delivery-help");
    await expect(page.locator(".count").first()).toHaveText(/^0 failing/);
    await expect(submit).toBeEnabled();
    // markup typed into a field is text, not HTML
    await page.getByLabel("Name", { exact: true }).fill('<img src=x onerror="window.__pwned=1">Label printing');
    await expect(page.locator(".preview img")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
    await page.getByLabel("Name", { exact: true }).fill("Label printing");

    // Submit with the keyboard. The author cannot approve their own entry.
    await activate(page, "Submit for review");
    await expect(status(page)).toHaveText("In review");
    await expect(page.getByRole("button", { name: "Approve" })).toBeDisabled();
    await expect(page.locator("#why-approve")).toHaveText("Switch to the Reviewer role to review.");

    // Reviewer: a short comment is refused, a real one rejects it
    await setRole(page, "reviewer");
    await page.getByLabel(/^Comment/).fill("no");
    await activate(page, "Reject");
    await expect(page.locator("#wf-msg")).toContainText("at least 10 characters");
    await expect(status(page)).toHaveText("In review");
    await page.getByLabel(/^Comment/).fill("Please say which printers are supported.");
    await activate(page, "Reject");
    await expect(status(page)).toHaveText("Draft");

    // Author resubmits, reviewer approves, admin publishes
    await setRole(page, "author");
    await activate(page, "Submit for review");
    await setRole(page, "reviewer");
    await activate(page, "Approve");
    await expect(status(page)).toHaveText("Approved");
    await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();
    await setRole(page, "admin");
    await activate(page, "Publish");
    await expect(page).toHaveURL(/#\/c\/label-printing$/);
    await expect(status(page)).toHaveText("Published");
    await expect(page.locator(".audit li strong")).toHaveText(["created", "submitted", "rejected", "submitted", "approved", "published"]);

    // It is now discoverable
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Discover" }).click();
    await expect(page.getByLabel("Search capabilities")).toHaveValue("delivery"); // search text is kept when you come back
    await page.getByLabel("Search capabilities").fill("");
    await expect(page.locator(".count")).toHaveText("14 of 14 capabilities");
    await expect(page.getByRole("heading", { level: 2, name: "Label printing" })).toBeVisible();
  });

  test("a downloaded Markdown file and JSON file contain the page", async ({ page }) => {
    await page.goto("./#/c/delivery-slot-estimator");
    const [md] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download Markdown" }).click()]);
    expect(md.suggestedFilename()).toBe("delivery-slot-estimator.md");
    const mdText = readFileSync((await md.path())!, "utf8");
    expect(mdText).toContain("# Delivery slot estimator");
    expect(mdText).toContain("## How to engage");
    const [js] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download JSON" }).click()]);
    const json = JSON.parse(readFileSync((await js.path())!, "utf8"));
    expect(json.schema).toBe("capability-atlas/v1");
    expect(json.capability.name).toBe("Delivery slot estimator");
  });

  test("an exported JSON file imports back as a draft", async ({ page }) => {
    await page.goto("./#/c/rate-limiting");
    const [js] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download JSON" }).click()]);
    const text = readFileSync((await js.path())!, "utf8");
    await page.getByRole("link", { name: "Workbench" }).click();
    await page.getByText("Import a capability from JSON").click();
    await page.getByLabel("Paste an exported JSON file").fill(text);
    await page.getByRole("button", { name: "Import as draft" }).click();
    await expect(page).toHaveURL(/#\/edit\/draft-\d+$/);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Rate limiting");
    await expect(page.getByText("Already used by another capability")).toBeVisible(); // AT002 catches the clash
  });

  test("browser back and forward move between views", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: "Gaps" }).click();
    await page.getByRole("link", { name: "Workbench" }).click();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gaps and stale pages");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find a capability");
    await page.goForward();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gaps and stale pages");
  });

  test("deep links open directly, and an unknown route says so", async ({ page }) => {
    await page.goto("./#/c/price-rules-engine");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Price rules engine");
    await expect(page.getByText(/Stale: this page was last reviewed/)).toBeVisible();
    await page.goto("./#/nowhere");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Not found");
  });
});

test.describe("accessibility in a real browser, including colour contrast", () => {
  const views: { name: string; hash: string; as?: "reviewer" | "admin" }[] = [
    { name: "discover", hash: "#/" },
    { name: "capability with widget", hash: "#/c/delivery-slot-estimator" },
    { name: "stale capability", hash: "#/c/price-rules-engine" },
    { name: "deprecated capability", hash: "#/c/promo-calendar" },
    { name: "in review, as reviewer", hash: "#/c/inventory-lookup", as: "reviewer" },
    { name: "workbench", hash: "#/work" },
    { name: "editor with failing checks", hash: "#/edit/draft-1", as: "reviewer" },
    { name: "gaps", hash: "#/gaps" },
    { name: "not found", hash: "#/nowhere" },
  ];
  for (const v of views) {
    test(`axe (WCAG 2.x A and AA, with contrast): ${v.name}`, async ({ page }) => {
      await page.goto("./");
      if (v.as) await setRole(page, v.as);
      await page.evaluate((h) => (location.hash = h), v.hash);
      await page.waitForTimeout(150);
      const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      expect(results.violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
    });
  }

  test("axe: widget showing an error, and empty search result", async ({ page }) => {
    await page.goto("./#/c/delivery-slot-estimator");
    await page.getByLabel(/Order hour/).fill("25");
    let results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
    await page.goto("./");
    await page.getByLabel("Search capabilities").fill("quantum llama");
    await expect(page.getByText("No capability matches")).toBeVisible();
    results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("reflow", () => {
  for (const width of [320, 375]) {
    test(`no horizontal page scroll at ${width}px on any view`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("./");
      for (const hash of ["#/", "#/c/delivery-slot-estimator", "#/c/rate-limiting", "#/work", "#/edit/draft-1", "#/gaps", "#/c/inventory-lookup"]) {
        if (hash.startsWith("#/edit")) await setRole(page, "reviewer");
        await page.evaluate((h) => (location.hash = h), hash);
        await page.waitForTimeout(100);
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        const wide = sw <= cw ? [] : await page.evaluate((limit) => [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > limit + 0.5).slice(0, 6).map((e) => `${e.tagName.toLowerCase()}.${e.className} right=${Math.round(e.getBoundingClientRect().right)}`), cw);
        expect(sw, `${hash} at ${width}px; wider than the screen: ${wide.join(" | ")}`).toBeLessThanOrEqual(cw);
      }
    });
  }
});

test.describe("privacy and safety", () => {
  test("makes no requests beyond the app's own files, even across the whole journey", async ({ page }) => {
    const origin = new URL(page.url() === "about:blank" ? "http://127.0.0.1:4174" : page.url()).origin;
    const external: string[] = [];
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (u.origin !== origin && u.protocol.startsWith("http")) external.push(r.url());
    });
    await page.goto("./");
    await page.getByLabel("Search capabilities").fill("rate");
    await page.getByRole("link", { name: "Rate limiting" }).first().click();
    await page.getByRole("link", { name: "Workbench" }).click();
    await page.getByRole("button", { name: "New capability from template" }).click();
    expect(external).toEqual([]);
  });

  test("keeps nothing between visits", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: "Workbench" }).click();
    await page.getByRole("button", { name: "New capability from template" }).click();
    await page.goto("./");
    await page.getByRole("link", { name: "Workbench" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(15);
    const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
    expect(stored).toBe(0);
  });
});
