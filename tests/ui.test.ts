// @vitest-environment jsdom
import axe from "axe-core";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Drives the real UI in jsdom through the primary journey, and runs an axe audit (WCAG 2.x A and AA
 * plus best practices) in every state it reaches. jsdom has no layout, so colour contrast and
 * reflow are checked separately (see docs/VERIFICATION.md).
 */
const fetchSpy = vi.fn();
const wait = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const $$ = <T extends HTMLElement = HTMLElement>(sel: string) => [...document.querySelectorAll<T>(sel)];
const byText = (sel: string, text: string | RegExp) => $$(sel).find((e) => (typeof text === "string" ? e.textContent?.includes(text) : text.test(e.textContent ?? "")));
const type = (el: HTMLElement | null | undefined, value: string) => {
  const input = el as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const choose = (el: HTMLElement | null | undefined, value: string) => {
  (el as HTMLSelectElement).value = value;
  el!.dispatchEvent(new Event("change", { bubbles: true }));
};
const check = (el: HTMLElement | null | undefined) => {
  (el as HTMLInputElement).click();
};
const nav = async (hash: string) => {
  location.hash = hash;
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await wait();
};
const clickBtn = async (text: string | RegExp) => {
  const b = byText("button, a.btn", text);
  if (!b) throw new Error(`no button "${text}"`);
  b.click();
  await wait();
};
const as = (role: "author" | "reviewer" | "admin") => {
  choose($("#role"), role);
  return wait();
};
const status = () => $$('[role="status"].sr').map((e) => e.textContent).join(" | ");

async function audit(label: string) {
  const res = await axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false } },
  });
  const summary = res.violations.map((v) => `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect(summary, `axe violations in "${label}"`).toEqual([]);
}

const GOOD = {
  name: "Label printing",
  summary: "Prints packing labels for every order, in the size the packers asked for.",
  whatItDoes: "Takes an order and returns a printable label with the address, the order number and the delivery day for the driver.",
  notFor: "Printing receipts",
  howToEngage: "Ask in #delivery-help for a printer profile.\nPrint a test label and check it with a packer.",
  serviceLevel: "Questions are answered within one working day.",
  limits: "Labels are 4 by 6 inches only.",
  owner: "Delivery Platform team",
  contact: "#delivery-help",
};

beforeAll(async () => {
  vi.stubGlobal("fetch", fetchSpy);
  window.scrollTo = () => {};
  const html = readFileSync("index.html", "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  document.documentElement.lang = "en";
  await import("../src/ui/main");
  await wait();
});

describe("AC-04..08, AC-26 discover", () => {
  it("initial view: 13 published capabilities, drafts hidden, axe clean", async () => {
    expect($("h1")!.textContent).toBe("Find a capability");
    expect($("#q")).not.toBeNull();
    expect($$("ul.cards > li")).toHaveLength(13);
    expect($(".count")!.textContent).toBe("13 of 13 capabilities");
    expect(document.body.textContent).not.toContain("Store inventory lookup");
    await audit("discover");
  });
  it("searching narrows results and announces the count", async () => {
    type($("#q"), "delivery");
    await wait();
    const names = $$("ul.cards h2").map((h) => h.textContent);
    expect(names[0]).toBe("Delivery slot estimator");
    expect($(".count")!.textContent).toMatch(/of 13 capabilities/);
  });
  it("facet counts update and filters combine", async () => {
    type($("#q"), "");
    await wait();
    check($("#f-maturity-stable"));
    await wait();
    expect($$("ul.cards > li").length).toBe(7);
    expect($("label[for=f-domain-Platform]")!.textContent).toContain("(2)");
    check($("#f-domain-Delivery"));
    await wait();
    expect($$("ul.cards > li").length).toBe(1);
    expect(document.activeElement?.id).toBe("f-domain-Delivery"); // focus survives the re-render
    await audit("discover filtered");
  });
  it("AC-05 an empty result says so and offers a way out", async () => {
    type($("#q"), "quantum llama");
    await wait();
    expect($(".empty")!.textContent).toMatch(/No capability matches/);
    await audit("discover empty");
    await clickBtn("Clear search and filters");
    expect($$("ul.cards > li")).toHaveLength(13);
    expect(($("#q") as HTMLInputElement).value).toBe("");
    expect($$("input[type=checkbox]:checked")).toHaveLength(0);
  });
  it("AC-08 a deprecated capability links to its replacement", async () => {
    const card = $$("ul.cards > li").find((li) => li.textContent?.includes("Promo calendar"))!;
    expect(card.textContent).toContain("Deprecated");
    expect(card.querySelector('a[href="#/c/price-rules-engine"]')).not.toBeNull();
  });
});

describe("AC-09..13 capability page and widgets", () => {
  it("renders the template sections in order, with a widget", async () => {
    await nav("#/c/delivery-slot-estimator");
    expect($("h1")!.textContent).toBe("Delivery slot estimator");
    const heads = $$("article h2").map((h) => h.textContent);
    expect(heads).toEqual(["Summary", "What it does", "Who it is for", "Not for", "How to engage", "Service level and limits", "Owner and contact", "Last reviewed"]);
    expect($(".widget")).not.toBeNull();
    expect($(".widget")!.textContent).toContain("Synthetic sample");
    await audit("capability page");
  });
  it("AC-11 the widget updates as inputs change and explains itself", async () => {
    const out = () => $(".widget-out")!.textContent!;
    expect(out()).toContain("Wednesday");
    choose($("#w-delivery-estimate-zone"), "Rural");
    expect(out()).toContain("Friday");
    expect($(".widget details ol")!.textContent).toContain("Rural zone takes 2 days");
  }, 10000);
  it("AC-11 invalid input shows a specific message and marks the field", async () => {
    type($("#w-delivery-estimate-hour"), "25");
    expect($("#w-delivery-estimate-hour-err")!.textContent).toMatch(/24|23 or less/);
    expect($("#w-delivery-estimate-hour")!.getAttribute("aria-invalid")).toBe("true");
    expect($(".widget-out")!.textContent).toMatch(/Fix 1 input/);
    await audit("widget with error");
    type($("#w-delivery-estimate-hour"), "9");
    expect($("#w-delivery-estimate-hour")!.hasAttribute("aria-invalid")).toBe(false);
  });
  it("AC-10 a stale page says so in words", async () => {
    await nav("#/c/price-rules-engine");
    expect($("article")!.textContent).toMatch(/Stale: this page was last reviewed more than 180 days ago/);
  });
  it("AC-13 shows the audit trail, oldest first", async () => {
    const items = $$(".audit li").map((li) => li.textContent!);
    expect(items).toHaveLength(4);
    expect(items[0]).toContain("created");
    expect(items[3]).toContain("published");
  });
  it("a capability without a widget says so", async () => {
    await nav("#/c/route-batching");
    expect($(".widget")).toBeNull();
    expect(document.body.textContent).toContain("No live sample");
  });
});

describe("AC-15..24 author, review, publish: the primary journey", () => {
  let id = "";
  it("workbench lists all 15 entries with their status", async () => {
    await nav("#/work");
    expect($$("tbody tr")).toHaveLength(15);
    expect($("caption")!.textContent).toMatch(/workflow status/);
    expect(byText("tbody tr", "Store inventory lookup")!.textContent).toContain("In review");
    await audit("workbench");
  });
  it("AC-15 a new draft starts from the template with failing checks and a blocked submit", async () => {
    await clickBtn("New capability from template");
    id = location.hash.split("/").pop()!;
    expect(id).toMatch(/^draft-\d+$/);
    expect($("h1")!.textContent).toBe("New capability");
    expect($(".checks")!.textContent).toContain("Fail");
    const submit = byText("button", "Submit for review") as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect($("#why-submit")!.textContent).toMatch(/readiness checks? fail/);
    expect(submit.getAttribute("aria-describedby")).toBe("why-submit");
    await audit("editor with failing checks");
  });
  it("AC-16 checks update as you type; the preview matches the page", async () => {
    const failing = () => Number($(".count")!.textContent!.match(/(\d+) failing/)![1]);
    const before = failing();
    type($("#e-name"), GOOD.name);
    expect(failing()).toBeLessThan(before);
    expect($(".preview h3")).not.toBeNull();
    type($("#e-summary"), GOOD.summary);
    type($("#e-whatItDoes"), GOOD.whatItDoes);
    check($("#e-aud-Store-operations"));
    type($("#e-notFor"), GOOD.notFor);
    type($("#e-howToEngage"), GOOD.howToEngage);
    type($("#e-serviceLevel"), GOOD.serviceLevel);
    type($("#e-limits"), GOOD.limits);
    type($("#e-owner"), GOOD.owner);
    type($("#e-contact"), "alex");
    expect(failing()).toBe(1); // contact is not a team email or channel
    expect($(".checks")!.textContent).toMatch(/team email or a channel/);
    type($("#e-contact"), GOOD.contact);
    expect(failing()).toBe(0);
    expect(($("#why-submit"))).toBeNull();
    expect((byText("button", "Submit for review") as HTMLButtonElement).disabled).toBe(false);
    expect(status()).toMatch(/0 failing/);
  });
  it("AC-15 the preview is the same rendering as the published page", async () => {
    const preview = $(".preview article")!.textContent;
    expect(preview).toContain("Prints packing labels");
    expect($$(".preview article h3").map((h) => h.textContent)).toHaveLength(8);
    await audit("editor all passing");
  });
  it("AC-29 markup typed into a field is shown as text, never parsed", async () => {
    type($("#e-name"), '<img src=x onerror="window.__pwned=1">Label printing');
    expect($(".preview img")).toBeNull();
    expect($("#main img")).toBeNull();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
    expect($(".preview")!.textContent).toContain('<img src=x onerror="window.__pwned=1">Label printing');
    type($("#e-name"), GOOD.name);
  });
  it("AC-18 submitting moves it to review; AC-22 the author cannot approve it", async () => {
    await clickBtn("Submit for review");
    expect(location.hash).toBe(`#/c/${id}`);
    expect($(".badge.status")!.textContent).toBe("In review");
    const approve = byText("button", "Approve") as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    expect($("#why-approve")!.textContent).toMatch(/Reviewer role/);
    await audit("in review as author");
  });
  it("AC-21 a reviewer who is not the author needs a real comment to reject", async () => {
    await as("reviewer");
    expect((byText("button", "Approve") as HTMLButtonElement).disabled).toBe(false);
    type($("#wf-comment"), "no");
    await clickBtn("Reject");
    expect($("#wf-msg")!.textContent).toMatch(/at least 10 characters/);
    expect($(".badge.status")!.textContent).toBe("In review");
    type($("#wf-comment"), "Please say which printers are supported.");
    await clickBtn("Reject");
    expect($(".badge.status")!.textContent).toBe("Draft");
    expect($$(".audit li").at(-1)!.textContent).toContain("Please say which printers are supported.");
    await audit("rejected");
  });
  it("AC-22 a role switch is announced, and a draft cannot be edited by someone else", async () => {
    await as("author");
    expect(status()).toMatch(/Now acting as Alex Author, Author/);
    await as("reviewer");
    expect(status()).toMatch(/Now acting as Riley Reviewer, Reviewer/);
    expect($("#why-edit")!.textContent).toMatch(/Only the author/);
    await nav(`#/edit/${id}`);
    expect($("h1")!.textContent).toBe("Cannot edit");
  });
  it("resubmit as author, approve as reviewer, publish as admin", async () => {
    await as("author");
    await nav(`#/c/${id}`);
    await clickBtn("Submit for review");
    await as("reviewer");
    await clickBtn("Approve");
    expect($(".badge.status")!.textContent).toBe("Approved");
    const publish = byText("button", "Publish") as HTMLButtonElement;
    expect(publish.disabled).toBe(true);
    expect($("#why-publish")!.textContent).toMatch(/Admin/);
    await as("admin");
    await clickBtn("Publish");
    expect(location.hash).toBe("#/c/label-printing");
    expect($(".badge.status")!.textContent).toBe("Published");
    await audit("published");
  });
  it("AC-23 the audit trail recorded every step in order", async () => {
    const actions = $$(".audit li strong").map((s) => s.textContent);
    expect(actions).toEqual(["created", "submitted", "rejected", "submitted", "approved", "published"]);
  });
  it("AC-07 the published capability is now in Discover (14 of 14)", async () => {
    await nav("#/");
    expect($(".count")!.textContent).toBe("14 of 14 capabilities");
    expect($$("ul.cards h2").map((h) => h.textContent)).toContain("Label printing");
  });
  it("AC-24 an admin deprecates only with a real replacement", async () => {
    await nav("#/c/label-printing");
    await clickBtn("Deprecate");
    expect($("#wf-msg")!.textContent).toMatch(/replacement/);
    choose($("#wf-replacement"), "delivery-slot-estimator");
    await clickBtn("Deprecate");
    expect($(".callout")!.textContent).toContain("Delivery slot estimator");
    expect($$(".audit li").at(-1)!.textContent).toContain("deprecated");
  });
});

describe("AC-14 import", () => {
  it("rejects bad JSON with one reason per problem, then imports a good file as a draft", async () => {
    await as("author");
    await nav("#/work");
    $<HTMLDetailsElement>("details")!.open = true;
    type($("#import-text"), JSON.stringify({ schema: "capability-atlas/v1", capability: { name: 5 } }));
    await clickBtn("Import as draft");
    expect($$("#import-msg li").length).toBeGreaterThan(3);
    expect($("#import-msg")!.getAttribute("role")).toBe("alert");
    await audit("import errors");
    const { toJSON } = await import("../src/core/export");
    const { initialAtlas } = await import("../src/data/seed");
    type($("#import-text"), toJSON(initialAtlas().entries[0]!.cap));
    await clickBtn("Import as draft");
    expect(location.hash).toMatch(/^#\/edit\/draft-\d+$/);
    expect(($("#e-name") as HTMLInputElement).value).toBe("Delivery slot estimator");
    expect($(".checks")!.textContent).toContain("AT002"); // name already used: the clash is caught
  });
});

describe("AC-25, AC-26 gaps and routing", () => {
  it("gaps lists the Data domain, stale pages and links to them", async () => {
    await nav("#/gaps");
    expect($("h1")!.textContent).toBe("Gaps and stale pages");
    expect(document.body.textContent).toContain("Domains with no stable capability");
    expect($("main")!.textContent).toContain("Data");
    expect($$("main a").map((a) => a.getAttribute("href"))).toEqual(expect.arrayContaining(["#/c/price-rules-engine", "#/c/data-export-requests"]));
    await audit("gaps");
  });
  it("an unknown route shows a not-found message with a way home", async () => {
    for (const h of ["#/nope", "#/c/missing-id", "#/edit/missing"]) {
      await nav(h);
      expect($("h1")!.textContent).toBe("Not found");
      expect($("main a")!.getAttribute("href")).toBe("#/");
    }
    await audit("not found");
  });
  it("AC-30 each view change moves focus to the heading, sets the title and announces", async () => {
    await nav("#/gaps");
    expect(document.activeElement).toBe($("h1"));
    expect(document.title).toBe("Gaps · Capability Atlas");
    await wait(60);
    expect(status()).toBe("Gaps.");
    expect($("nav a[aria-current=page]")!.textContent).toBe("Gaps");
  });
  it("the skip link focuses main without changing the route", async () => {
    await nav("#/gaps");
    const before = location.hash;
    $<HTMLAnchorElement>("a.skip")!.click();
    expect(document.activeElement).toBe($("main"));
    expect(location.hash).toBe(before);
    expect($("h1")!.textContent).toBe("Gaps and stale pages");
  });
  it("has a skip link, one h1 and one main landmark", () => {
    expect($('a.skip[href="#main"]')).not.toBeNull();
    expect($$("h1")).toHaveLength(1);
    expect($$("main")).toHaveLength(1);
    expect($("#main")!.getAttribute("tabindex")).toBe("-1");
  });
});

describe("AC-27, AC-28 no network, labeled synthetic", () => {
  it("made no network calls during the whole journey", () => {
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("source code contains no network primitives", () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(`${dir}/${d.name}`) : [`${dir}/${d.name}`]));
    for (const f of files("src").filter((x) => x.endsWith(".ts"))) {
      const text = readFileSync(f, "utf8");
      for (const banned of ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "EventSource", "localStorage", "innerHTML", "insertAdjacentHTML", "document.write"]) expect(text.includes(banned), `${f} uses ${banned}`).toBe(false);
    }
  });
  it("labels the data as synthetic and the roles as a simulation", async () => {
    await nav("#/");
    const pills = $$(".pill").map((p) => p.textContent);
    expect(pills).toEqual(expect.arrayContaining(["Synthetic data", "Fictional company: Tidewater Co-op", "Roles are a simulation, no sign-in"]));
    expect($("label[for=role]")!.textContent).toContain("simulated");
  });
});
