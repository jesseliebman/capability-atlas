import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHOICES, LINKS, MAP, PARTS } from "../prototypes/menu/content";

describe("the menu's content", () => {
  it("has exactly one choice that holds up, and it is the one from the person who does the work", () => expect(CHOICES.filter((c) => c.holds).map((c) => c.from)).toEqual(["The person who makes the report"]));
  it("gives every choice its own consequence and its own limit", () => { for (const key of ["headline", "then", "limit"] as const) expect(new Set(CHOICES.map((c) => c[key])).size).toBe(CHOICES.length); });
  it("leaves only the limit to the visitor", () => { expect(PARTS.filter((p) => !p.says).map((p) => p.id)).toEqual(["not"]); expect(MAP.filter((s) => !s.not).map((s) => s.id)).toEqual(["report"]); });
  it("puts nothing on the menu that the old page didn't mention", () => { for (const s of MAP) expect(LINKS.map((l) => l.id)).toContain(s.id); });
  it("makes no network call, stores nothing and never injects markup", () => {
    const src = ["main", "content"].map((f) => readFileSync(`prototypes/menu/${f}.ts`, "utf8")).join("\n");
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
  });
});
