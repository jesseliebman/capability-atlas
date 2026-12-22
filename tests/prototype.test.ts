import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAPABILITIES, CLAIMS, FIELD_LABEL, GAPS, lineById, SCENES, SOURCES } from "../prototypes/experience/corpus";
import { ask, planTest, readTest, searchScenes } from "../prototypes/experience/logic";

const got = (q: string) => { const a = ask(q); return a.ok ? `${a.cap.id}:${a.lead.id}` : "none"; };

describe("experience prototype: knowledge base", () => {
  it("backs every sentence with a line that exists and has not been superseded", () => {
    for (const c of CLAIMS) {
      expect(c.cites.length, c.id).toBeGreaterThan(0);
      for (const id of c.cites) { expect(lineById.has(id), `${c.id} ${id}`).toBe(true); expect(lineById.get(id)!.supersededBy, id).toBeUndefined(); }
    }
  });
  it("answers the same six things for every capability", () => {
    for (const cap of CAPABILITIES) expect(CLAIMS.filter((c) => c.cap === cap.id).map((c) => c.field).sort()).toEqual(Object.keys(FIELD_LABEL).sort());
  });
  it("uses every document", () => {
    const used = new Set(CLAIMS.flatMap((c) => c.cites.map((x) => lineById.get(x)!.source.id)));
    expect([...used].sort()).toEqual(SOURCES.map((s) => s.id).sort());
  });
});

describe("experience prototype: what is missing", () => {
  it("names one gap for every capability, and never answers it from a source", () => {
    expect(Object.keys(GAPS).sort()).toEqual(CAPABILITIES.map((c) => c.id).sort());
    for (const g of Object.values(GAPS)) expect(g).toMatch(/^Nobody has written down/);
  });
});

describe("experience prototype: question box", () => {
  it.each([
    ["How long does a page test take?", "test:C02"],
    ["How small is too small for a test?", "test:C04"],
    ["Which revenue number is right?", "number:C19"],
    ["What do you need to pick what to fix?", "next:C15"],
    ["Did people keep the mattress?", "kept:C07"],
    ["Did my new page work?", "test:C01"],
    ["how do you define revenue per visitor", "number:C23"],
  ])("%s", (q, want) => expect(got(q)).toBe(want));
  it.each(["Who should we hire next?", "What is the weather in Paris?", "", "the of and", "Can you fix my laptop?", "What is our parental leave policy?"])("says nothing is written down: %s", (q) => expect(got(q)).toBe("none"));
  it("names the words it could not find", () => { const a = ask("Who should we hire next?"); expect(!a.ok && a.missing).toContain("hire"); });
});

describe("experience prototype: arithmetic", () => {
  it("reads the example test as about 100 extra, with a range that excludes zero", () => expect(readTest(500)).toMatchObject({ extra: 100, low: 39, high: 161, clear: true }));
  it("will not call a small gap", () => expect(readTest(570).clear).toBe(false));
  it("matches the textbook sample size for 10% against 12%", () => { const p = planTest(5000, 0.1, 0.2)!; expect(p.perLane).toBeGreaterThan(3830); expect(p.perLane).toBeLessThan(3850); expect(p.verdict).toBe("go"); });
  it("never recommends a test that breaks the team's own 500 click floor", () => {
    for (const reach of [500, 2000, 20000]) for (const base of [0.01, 0.1, 0.2]) for (const lift of [0.05, 0.2, 0.5]) expect(planTest(reach, base, lift)!.clicks).toBeGreaterThanOrEqual(500);
  });
  it("says no when the wait is too long, and rejects impossible inputs", () => { expect(planTest(500, 0.01, 0.05)!.verdict).toBe("no"); expect(planTest(0, 0.1, 0.1)).toBeNull(); expect(planTest(100, 0.9, 0.5)).toBeNull(); });
  it("keeps the picture and the transcript in agreement", () => { expect(SCENES[4].text).toContain("600"); expect(SCENES[4].text).toContain("500"); expect(searchScenes("coin puts")).toEqual([1]); expect(searchScenes("zebra")).toEqual([]); });
});

it("experience prototype makes no network call and never injects markup", () => {
  const src = ["main", "logic", "corpus", "flow"].map((f) => readFileSync(`prototypes/experience/${f}.ts`, "utf8")).join("\n");
  expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
});
