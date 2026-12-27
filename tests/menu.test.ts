import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWER, ANSWERED, ASKED_UNDER, item, ITEMS, NEXT, QUESTIONS, SOURCE, under } from "../prototypes/menu/content";

describe("the menu's content", () => {
  it("gives every question the same number of things, and loses none in the sorting", () => { for (const q of QUESTIONS) expect(under(q.id)).toHaveLength(2); expect(QUESTIONS.flatMap((q) => under(q.id))).toHaveLength(ITEMS.length); });
  it("points to one file about the coupon, and doesn't give the answer away in the pile", () => {
    expect(item(ANSWER)?.question).toBe(ASKED_UNDER); expect(item(ANSWER)!.inside).toContain("test of the coupon");
    for (const i of ITEMS) expect(i.inside, i.file).not.toMatch(/^Yes|at random|outsold|sold more/);
    expect(item("survey")!.inside).toContain("Nobody asked about the coupon.");
  });
  it("backs the answer with a line, a role and a date, and says they're made up", () => { expect(SOURCE.line).toMatch(/at random.*outsold/); expect(SOURCE.by).toBe(item(ANSWER)!.who); expect(SOURCE.date).toMatch(/^March \d+, 2026$/); expect(SOURCE.note).toContain("Made up"); });
  it("words the plan to keep it current as something not done yet", () => { expect(NEXT).toMatch(/^Give each item an owner and a check-by date/); expect(NEXT).not.toMatch(/\bI (gave|added|built|set)\b/); });
  it("doesn't give the answer away in the file's name", () => { for (const i of ITEMS) expect(i.file).not.toMatch(/coupon|test/i); });
  it("never puts high trust on something that isn't in use", () => { for (const i of ITEMS) if (i.status !== "In use") expect(i.trust, i.name).not.toMatch(/^High/); });
  it("says what made the coupon test fair everywhere it gives the answer", () => { expect(item(ANSWER)!.trust).toMatch(/^High\. .*at random.*luck/); expect(SOURCE.line).toContain("at random"); expect(ANSWERED).toMatch(/^Yes\. Randomly picked stores sold more/); });
  it("never puts high trust on a file whose own name or contents doubt it", () => { for (const i of ITEMS) if (/old\?|draft|guess/i.test(i.file + i.inside)) expect(i.trust, i.name).not.toMatch(/^High/); });
  it("gives a reason with every trust label", () => { for (const i of ITEMS) expect(i.trust, i.name).toMatch(/^(High|Some|Not much yet|None yet)\. \S+ .+\.$/); });
  it("only says something doesn't cover the coupon when it doesn't", () => { for (const i of ITEMS) if (i.question !== ASKED_UNDER) expect(`${i.name} ${i.tells} ${i.limit}`).not.toMatch(/coupon/i); });
  it("says where everything stops, in its own words, and names a job to ask", () => { expect(new Set(ITEMS.map((i) => i.limit)).size).toBe(ITEMS.length); for (const i of ITEMS) expect(i.who).toMatch(/^The .+ lead$/); });
  it("makes no network call, stores nothing and never injects markup", () => {
    const src = ["main", "content", "ask", "arrived", "flow", "dom"].map((f) => readFileSync(`prototypes/menu/${f}.ts`, "utf8")).join("\n");
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
  });
});

describe("head tags", () => {
  const SITE = "https://jesseliebman.github.io/capability-atlas/", html = readFileSync("prototypes/menu/index.html", "utf8");
  it("say what this is, and at one address", () => {
    const meta = (name: string) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`).exec(html)?.[1];
    for (const name of ["og:title", "og:description", "og:image:alt"]) expect(meta(name), name).toBeTruthy();
    expect(meta("og:type")).toBe("website"); expect(meta("og:url")).toBe(SITE); expect(meta("og:image")).toBe(`${SITE}share.png`); expect(meta("twitter:card")).toBe("summary_large_image");
    expect(html).toContain(`<link rel="canonical" href="${SITE}" />`); expect(html).toMatch(/<link rel="icon" href="[./]+icon\.svg"/);
  });
  it("has a 1200 by 630 share picture under 300KB", () => { const png = readFileSync("prototypes/menu/public/share.png"); expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]); expect(png.length).toBeLessThan(300_000); });
});

it("never sends anybody to another version, or names one", () => {
  for (const f of ["main.ts", "content.ts", "ask.ts", "arrived.ts", "flow.ts", "index.html"]) expect(readFileSync(`prototypes/menu/${f}`, "utf8"), f).not.toMatch(/(first|second|earlier|older)[ -]version|mattress/i);
});
