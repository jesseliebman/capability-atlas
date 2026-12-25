import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWER, item, ITEMS, QUESTIONS, under } from "../prototypes/menu/content";

describe("the menu's content", () => {
  it("gives every question the same number of things, and loses none in the sorting", () => { for (const q of QUESTIONS) expect(under(q.id)).toHaveLength(2); expect(QUESTIONS.flatMap((q) => under(q.id))).toHaveLength(ITEMS.length); });
  it("says yes to the leader in exactly one file", () => { expect(ITEMS.filter((i) => i.inside.startsWith("Yes")).map((i) => i.id)).toEqual([ANSWER]); expect(item(ANSWER)?.question).toBe("difference"); });
  it("doesn't give the answer away in the file's name", () => { for (const i of ITEMS) expect(i.file).not.toMatch(/coupon|test/i); });
  it("never puts high trust on something that isn't in use", () => { for (const i of ITEMS) if (i.status !== "In use") expect(i.trust, i.name).not.toMatch(/^High/); });
  it("says where everything stops, in its own words, and names a job to ask", () => { expect(new Set(ITEMS.map((i) => i.limit)).size).toBe(ITEMS.length); for (const i of ITEMS) expect(i.who).toMatch(/^The .+ lead$/); });
  it("makes no network call, stores nothing and never injects markup", () => {
    const src = ["main", "content"].map((f) => readFileSync(`prototypes/menu/${f}.ts`, "utf8")).join("\n");
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
  });
});
