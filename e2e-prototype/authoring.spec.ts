import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// The second path: a new document arrives, somebody decides, and the same questions are asked again.
const open = async (page: Page, step = "new-document") => { await page.goto("about:blank"); await page.goto(`./#${step}`); };
const next = (page: Page) => page.locator("#next");
const press = (page: Page, id: string) => page.locator(`#${id}`).click();
const squash = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
const WHY = "It isn't what the line says.";
const reject = async (page: Page, id: string) => { await press(page, `reject-${id}`); await page.locator("#form-reason").fill(WHY); await press(page, "form-ok"); };
const after = (page: Page) => page.locator(".after"), before = (page: Page) => page.locator(".before");
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);

test("approve all: one gap closes, one stays open, and every changed answer names its approval", async ({ page }) => {
  await page.goto("./#ask/kept");
  await page.getByRole("button", { name: "When does the return window close?" }).click();
  await page.getByRole("link", { name: "See how a gap gets filled" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A new document arrived.");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.locator("main")).toContainText("prepared for this demo, not extracted by AI.");
  await expect(page.locator("main")).toContainText("Alex Author and Riley Reviewer are made up.");
  await next(page).click();
  await press(page, "approve-P1"); await press(page, "approve-P2");
  await expect(page.locator("#card-P2")).toContainText("Look again. The line says “usually”. This fact doesn't.");
  // No line, no approval, whatever is pressed.
  await expect(page.locator("#approve-P3")).toBeDisabled(); await expect(page.locator("#edit-P3")).toBeDisabled();
  await page.locator("#approve-P3").click({ force: true }); await page.locator("#approve-P3").evaluate((e: HTMLButtonElement) => { e.disabled = false; e.click(); });
  await expect(page.locator("#card-P3 .state")).toHaveCount(0);
  await next(page).click(); await press(page, "replace-P4"); await next(page).click();
  await expect(page.locator(".sub")).toHaveText("3 answers changed. 1 gap closed, 1 still open.");
  const expected = [["Nobody wrote that down.", "100 nights", "You approved this, as Riley Reviewer.", "“Every store we send readers to now gives"], ["I couldn't find that.", "always arrives", "You approved this, as Riley Reviewer.", "“The refund usually arrives within ten days.”"], ["once a month", "every Friday", "You replaced the old fact, as Riley Reviewer.", "“Each number still has one owner."]];
  for (const [i, [was, now, who, line]] of expected.entries()) {
    await press(page, `a-${i}`);
    await expect(before(page)).toContainText(was!); await expect(after(page).locator(".big")).toContainText(now!);
    await expect(page.locator(".trail li.done")).toHaveCount(4); await expect(page.locator(".trail")).toContainText(who!); await expect(after(page)).toContainText(line!.replace(/[“”]/g, ""));
  }
  await press(page, "a-3");
  await expect(after(page)).toContainText("After: still a gap"); await expect(after(page)).toContainText("Nobody wrote down a payout-change rule.");
  await expect(before(page)).toContainText("The same."); await expect(page.locator(".because")).toHaveCount(0);
});

test("reject all: every answer stays as it was", async ({ page }) => {
  await open(page, "new-facts");
  await press(page, "reject-P1"); await page.locator("#form-reason").fill("too short"); await press(page, "form-ok");
  await expect(page.locator("#form-error")).toHaveText("Give a reason of 10 letters or more.");
  await expect(page.locator("#form-reason")).toBeFocused(); await expect(page.locator("#form-reason")).toHaveValue("too short"); await expect(page.locator("#form-reason")).toHaveAttribute("aria-invalid", "true");
  await press(page, "form-no");
  for (const id of ["P1", "P2", "P3"]) await reject(page, id);
  await next(page).click(); await reject(page, "P4"); await expect(page.locator("#card-P4")).toContainText("Kept the old one");
  await next(page).click();
  await expect(page.locator(".sub")).toHaveText("No answer changed. No new fact is approved. 2 gaps are still open.");
  for (const i of [0, 1, 2, 3]) { await press(page, `a-${i}`); await expect(before(page)).toContainText("The same."); await expect(after(page)).not.toContainText(/You (changed|approved|replaced|kept both)/); await expect(page.locator(".because")).toHaveText(i < 2 ? ["The new email covers this, but that fact isn't approved."] : []); await expect(page.locator(".trail li.done")).toHaveCount(i === 3 ? 0 : 2); await expect(page.locator(".trail li.stopped").first()).toContainText(["You rejected this", "You rejected this", "You kept the old one", "No document does."][i]!); }
  await page.locator("#again-q").fill("How many nights do people have to return a mattress?"); await page.keyboard.press("Enter");
  await expect(before(page)).toContainText("The same."); await expect(page.locator("main")).not.toContainText("100 nights");
});

test("keep both: the answer shows the disagreement, and undo gives back the old one", async ({ page }) => {
  await open(page, "new-conflict");
  await expect(page.locator(".sides .fact")).toHaveText(["Once a month", "Every Friday"]);
  await expect(page.locator("main q").first()).toBeHidden(); await press(page, "both-lines"); await expect(page.locator("main q:visible")).toHaveCount(2);
  await press(page, "both-P4"); await next(page).click(); await press(page, "a-2");
  await expect(after(page).locator(".big")).toHaveText("Two documents disagree. Nobody has settled it.");
  for (const t of ["Changes are reviewed once a month.", "Changes are reviewed every Friday.", "What our numbers mean, 2026", "Notes from the numbers meeting, 2026"]) await expect(after(page)).toContainText(t);
  await page.locator("#back").click(); await press(page, "undo-P4"); await next(page).click();
  await expect(before(page)).toContainText("The same."); await expect(after(page).locator(".big")).toContainText("once a month");
});

test("an edit needs a reason, and the answer uses the edited words", async ({ page }) => {
  await open(page, "new-facts");
  // One fact is open at a time, and any other opens with a press.
  await expect(page.locator("#edit-P1")).toBeVisible(); await expect(page.locator("#edit-P2")).toHaveCount(0);
  await press(page, "open-P2"); await expect(page.locator("#edit-P1")).toHaveCount(0); await expect(page.locator("#reject-P2")).toBeFocused();
  await press(page, "edit-P2"); await expect(page.locator("#form-text")).toBeFocused();
  await press(page, "form-ok"); await expect(page.locator("#form-error")).toContainText("Change the fact first");
  // Typed text is only ever text.
  await page.locator("#form-text").fill("The refund usually arrives <img src=x onerror=alert(1)> within ten days."); await press(page, "form-ok"); await expect(page.locator("#form-error")).toContainText("Give a reason");
  await page.locator("#form-reason").fill(WHY); await page.keyboard.press("Enter");
  await expect(page.locator("#card-P2")).toContainText("Approved with a change"); await expect(page.locator("#card-P2 .warn")).toHaveCount(0); await expect(page.locator("main img")).toHaveCount(0);
  await page.goto("./#new-answers"); await press(page, "a-1");
  await expect(after(page).locator(".big")).toContainText("usually arrives <img");
  await expect(page.locator(".trail")).toContainText("You changed and approved this, as Riley Reviewer.");
});

test("each decision is announced, in the accessibility tree, and leaves the keyboard on Undo", async ({ page }) => {
  await open(page, "new-facts");
  const heard = async (text: string) => { const s = page.getByRole("status"); await expect(s).toContainText(text); expect(squash(await s.ariaSnapshot())).toContain(text); };
  await press(page, "approve-P1"); await heard("Approved: People have 100 nights to return a mattress"); await expect(page.locator("#undo-P1")).toBeFocused();
  await press(page, "undo-P1"); await heard("Undone. This fact is waiting again, and no answer uses it."); await expect(page.locator("#approve-P1")).toBeFocused();
  await press(page, "open-P2"); await press(page, "approve-P2"); await heard("Look again. The line says “usually”.");
  await press(page, "undo-P2"); await press(page, "edit-P2"); await page.locator("#form-text").fill("The refund usually arrives in ten days."); await page.locator("#form-reason").fill(WHY); await press(page, "form-ok"); await heard("Approved with a change: The refund usually arrives in ten days.");
  await press(page, "open-P3"); await press(page, "reject-P3"); await press(page, "form-ok"); await heard("Give a reason of 10 letters or more."); await page.locator("#form-reason").fill(WHY); await press(page, "form-ok"); await heard("Rejected: Most people decide");
  await expect(page.locator("#undo-P3")).toBeFocused();
  await next(page).click();
  await press(page, "replace-P4"); await heard("Replaced the old one: Each number"); await press(page, "undo-P4"); await expect(page.locator("#replace-P4")).toBeFocused();
  await press(page, "both-P4"); await heard("Kept both: Each number"); await press(page, "undo-P4");
  await reject(page, "P4"); await heard("Kept the old one: Each number has one owner. Changes are reviewed once a month.");
  await next(page).click(); await press(page, "a-1"); await heard("New answer. The refund usually arrives in ten days.");
});

test("the whole path works by keyboard alone", async ({ page }) => {
  await open(page);
  const tabTo = async (id: string) => { for (let i = 0; i < 60; i++) { if (await page.evaluate((x) => document.activeElement?.id === x, id)) return; await page.keyboard.press("Tab"); } throw new Error(`never reached ${id}`); };
  const go = async (id: string) => { await tabTo(id); await page.keyboard.press("Enter"); };
  await go("next");
  await go("approve-P1"); await go("edit-P2"); await page.keyboard.press("ControlOrMeta+a"); await page.keyboard.type("The refund usually arrives within ten days."); await tabTo("form-reason"); await page.keyboard.type(WHY); await page.keyboard.press("Enter");
  await go("reject-P3"); await page.keyboard.type(WHY); await page.keyboard.press("Enter"); await expect(page.locator("#card-P3")).toContainText("Rejected");
  await go("next"); await go("replace-P4"); await go("next"); await go("a-0"); await expect(after(page)).toContainText("100 nights");
  await go("next"); await expect(page.locator(".history")).toContainText("Riley Reviewer approved");
  await go("again"); await expect(page.getByRole("heading", { level: 1 })).toHaveText("What do you want to know?");
});

test("the record says who did what, keeps what was replaced and undone, and can be downloaded", async ({ page }) => {
  await open(page, "new-facts"); await press(page, "approve-P1"); await press(page, "undo-P1"); await press(page, "approve-P1"); await next(page).click(); await press(page, "replace-P4"); await next(page).click(); await next(page).click();
  const h = page.locator(".history li");
  await expect(h).toHaveCount(8);
  // Where each fact stands is in plain sight. The steps are one press away.
  await expect(page.locator(".standing li")).toHaveText([/^Approved.*100 nights/, /^Not decided/, /^Not decided/, /^Replaced the old one.*every Friday/]);
  await expect(h.first()).toBeHidden(); await press(page, "steps"); await expect(h.first()).toBeVisible();
  await expect(h.nth(0)).toContainText("Alex Author proposed"); await expect(h.nth(5)).toContainText("Riley Reviewer took back a decision on");
  await expect(h.nth(7)).toContainText("Replaced: “Each number has one owner. Changes are reviewed once a month.”");
  const [file] = await Promise.all([page.waitForEvent("download"), press(page, "save-record")]), r = JSON.parse(readFileSync(await file.path(), "utf8"));
  expect(file.suggestedFilename()).toBe("pillow-fort-decisions.json");
  expect(r.about).toContain("not extracted by AI"); expect(r.history).toHaveLength(8);
  expect(r.answers.map((a: { change: string }) => a.change)).toEqual(["Gap closed", "New lines to check", "Changed", "Still a gap"]);
});

test("Back, a shared link and a reload all work, and a reload clears every decision", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1") && !r.url().startsWith("blob:")) sent.push(r.url()); });
  await open(page, "new-facts"); await press(page, "approve-P1"); await next(page).click();
  await expect(page).toHaveURL(/#new-conflict$/);
  await page.goBack(); await expect(page.locator("#card-P1")).toContainText("Approved");
  await page.goForward(); await next(page).click(); await press(page, "a-0"); await expect(after(page)).toContainText("Gap closed", { ignoreCase: true });
  await page.reload();
  await expect(page).toHaveURL(/#new-answers$/); await expect(page.locator(".sub")).toContainText("No answer changed. No new fact is approved.");
  await open(page, "new-record"); await expect(page.locator(".history li")).toHaveCount(4);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ""]);
  expect(sent).toEqual([]);
  // Back out of the first step goes to the question box somebody came from, or to the start if there wasn't one.
  await open(page); await page.locator("#back").click(); await expect(page).toHaveURL(/#question$|\/$/); await expect(page.getByText("Step 1 of 3: Your question")).toBeAttached();
  await open(page, "ask/kept"); await press(page, "t-2"); await press(page, "to-review"); await page.locator("#back").click(); await expect(page).toHaveURL(/#ask\/kept$/); await expect(page.locator(".reply")).toContainText("Nobody wrote that down.");
});

test("what is decided here doesn't reach the rest of the app", async ({ page }) => {
  await open(page, "ask/kept"); await press(page, "t-2");
  const was = await page.locator(".reply").innerText(), record = await page.locator("#record").textContent();
  await press(page, "to-review"); await next(page).click(); await press(page, "approve-P1");
  await page.locator("#back").click(); await page.locator("#back").click();
  expect(await page.locator(".reply").innerText()).toBe(was); expect(await page.locator("#record").textContent()).toBe(record);
});

for (const [width, height] of [[320, 740], [345, 740], [390, 844], [1280, 800]] as const)
  test(`every screen fits, passes axe and shows what a press did, at ${width}px`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: "reduce" });
    const check = async (at: string) => {
      // At the end of the page nothing is left under the bar at the bottom, so every control is measured whole.
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
      expect(await scan(page), at).toEqual([]);
      const controls = await page.locator(".bar button:visible, .bar a:visible, .progress button, main button:visible").evaluateAll((all) => all.map((e) => ({ id: e.id, h: e.getBoundingClientRect().height, y: Math.round((e.getBoundingClientRect().top + e.getBoundingClientRect().bottom) / 2), bar: !!e.closest(".bar") })));
      for (const c of controls) expect(c.h, `${at} ${c.id}`).toBeGreaterThanOrEqual(44);
      expect(new Set(controls.filter((c) => c.bar).map((c) => c.y)).size, at).toBe(1);
      expect(await page.locator(".progress button").evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth).length), at).toBe(0);
    };
    const seen = async (s: string) => { await expect(page.locator(s)).toBeInViewport({ ratio: 1 }); expect(await page.locator(s).evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector(".bar")!.getBoundingClientRect().top), s).toBe(true); };
    await open(page); await press(page, "made"); await check("email"); await next(page).click(); await check("facts");
    await press(page, "approve-P1"); await seen("#card-P1 .state"); await press(page, "approve-P2"); await seen("#card-P2 .warn"); await press(page, "undo-P2"); await press(page, "edit-P2"); await seen("#form-text"); await press(page, "form-ok"); await seen("#form-error"); await check("editing"); await press(page, "form-no"); await press(page, "approve-P2");
    await press(page, "reject-P3"); await press(page, "form-ok"); await seen("#form-error"); await page.locator("#form-reason").fill(WHY); await press(page, "form-ok"); await seen("#card-P3 .state"); await check("decided");
    await next(page).click(); await press(page, "both-lines"); await check("conflict"); await press(page, "both-P4"); await seen("#card-P4 .state"); await check("kept both"); await next(page).click(); await check("answers");
    for (const i of [0, 1, 2, 3]) { await press(page, `a-${i}`); await seen(".after .big"); await check(`answer ${i}`); }
    await page.locator("#again-q").fill("What is the weather in Paris?"); await page.keyboard.press("Enter"); await check("no match");
    await page.locator("#again-q").fill("Why do requests get stuck?"); await page.keyboard.press("Enter"); await check("closest lines");
    await next(page).click(); await press(page, "steps"); await check("record");
  });

test("the first screen leads to who decides, and the answer shows how far each fact got", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.locator("#to-new")).toBeInViewport({ ratio: 1 });
  await page.locator("#to-new").press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A new document arrived.");
  // Nothing decided: the line and the fact are there, and it waits for a person.
  await open(page, "new-answers"); await press(page, "a-0");
  const stops = page.locator(".trail li");
  await expect(stops).toHaveCount(4); await expect(page.locator(".trail li.waiting")).toHaveCount(2); await expect(stops.nth(2)).toContainText("Nobody has yet.");
  await expect(after(page)).toContainText("Nobody wrote that down."); await expect(after(page)).toContainText("The new email covers this, but that fact isn't approved.");
  await page.locator("#again-q").fill("What is the weather in Paris?"); await page.keyboard.press("Enter");
  await expect(page.locator(".after")).toBeVisible(); await expect(page.locator(".trail")).toHaveCount(0);
  await page.goBack(); await expect(page).not.toHaveURL(/weather/i);
});
