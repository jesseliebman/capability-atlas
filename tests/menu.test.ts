import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWER, ANSWERED, ASKED_UNDER, item, ITEMS, QUESTIONS, under } from "../prototypes/menu/content";

describe("the menu's content", () => {
  it("gives every question the same number of things, and loses none in the sorting", () => { for (const q of QUESTIONS) expect(under(q.id)).toHaveLength(2); expect(QUESTIONS.flatMap((q) => under(q.id))).toHaveLength(ITEMS.length); });
  it("says yes to the leader in exactly one file", () => { expect(ITEMS.filter((i) => i.inside.startsWith("Yes")).map((i) => i.id)).toEqual([ANSWER]); expect(item(ANSWER)?.question).toBe(ASKED_UNDER); });
  it("doesn't give the answer away in the file's name", () => { for (const i of ITEMS) expect(i.file).not.toMatch(/coupon|test/i); });
  it("never puts high trust on something that isn't in use", () => { for (const i of ITEMS) if (i.status !== "In use") expect(i.trust, i.name).not.toMatch(/^High/); });
  it("says what made the coupon test fair everywhere it gives the answer", () => { expect(item(ANSWER)!.trust).toMatch(/^High\. .*at random.*luck/); expect(item(ANSWER)!.inside).toContain("at random"); expect(ANSWERED).toMatch(/^Yes\. Randomly picked stores sold more/); });
  it("never puts high trust on a file whose own name or contents doubt it", () => { for (const i of ITEMS) if (/old\?|draft|guess/i.test(i.file + i.inside)) expect(i.trust, i.name).not.toMatch(/^High/); });
  it("gives a reason with every trust label", () => { for (const i of ITEMS) expect(i.trust, i.name).toMatch(/^(High|Some|Not much yet|None yet)\. \S+ .+\.$/); });
  it("only says something doesn't cover the coupon when it doesn't", () => { for (const i of ITEMS) if (i.question !== ASKED_UNDER) expect(`${i.name} ${i.tells} ${i.limit}`).not.toMatch(/coupon/i); });
  it("says where everything stops, in its own words, and names a job to ask", () => { expect(new Set(ITEMS.map((i) => i.limit)).size).toBe(ITEMS.length); for (const i of ITEMS) expect(i.who).toMatch(/^The .+ lead$/); });
  it("makes no network call, stores nothing and never injects markup", () => {
    const src = ["main", "content"].map((f) => readFileSync(`prototypes/menu/${f}.ts`, "utf8")).join("\n");
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
  });
});
