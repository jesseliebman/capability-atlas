import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAPABILITIES, CLAIMS, COUNTED, DEFINITIONS, FIELD_LABEL, GAPS, lineById, SOURCES, WHAT_IF } from "../prototypes/experience/corpus";
import { ask, readIf } from "../prototypes/experience/logic";
import { topicMarkdown, topicRecord } from "../prototypes/experience/topic";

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

describe("experience prototype: the what-if", () => {
  it("counts what the documents say was counted", () => {
    const said = COUNTED.cites.map((id) => lineById.get(id)!.text).join(" ");
    for (const n of [COUNTED.newPage, COUNTED.oldPage, COUNTED.readersEach]) expect(said).toContain(n.toLocaleString("en-US"));
  });
  // By hand: 1.96 * sqrt((.12*.88 + .10*.90) / 5000) * 5000 = 61.3 either side of the gap.
  it.each([[0, 100, 39, 161, true], [30, 70, 9, 131, true], [40, 60, -1, 121, false], [100, 0, -61, 61, false]])("with %i readier readers", (x, left, low, high, holds) => expect(readIf(x)).toMatchObject({ left, low, high, holds }));
  it("only ever weakens as more is supposed, and never touches the counts", () => {
    const before = JSON.stringify(COUNTED), held = Array.from({ length: 11 }, (_, i) => readIf(i * WHAT_IF.step).holds);
    expect(held).toEqual([...held].sort((a, b) => Number(b) - Number(a)));
    expect(JSON.stringify(COUNTED)).toBe(before);
  });
});

describe("experience prototype: the knowledge behind a page", () => {
  it.each(CAPABILITIES.map((c) => c.id))("%s: every source it names is in the file, and Markdown holds everything JSON does", (id) => {
    const r = topicRecord(id), md = topicMarkdown(id), quotes = r.sources.flatMap((s) => s.quotes), have = new Set(quotes.map((q) => q.id));
    expect(r.facts).toHaveLength(6);
    expect(r.definitions).toHaveLength(DEFINITIONS[id]!.length);
    for (const x of [...r.facts, ...r.definitions, ...(r.interactive ? [r.interactive, r.interactive.counted] : [])]) for (const s of x.sources) expect(have.has(s), s).toBe(true);
    for (const q of quotes) expect(q.text).toBe(lineById.get(q.id)!.text);
    for (const t of [r.question, r.missing, ...r.caveats, ...r.facts.map((f) => f.text), ...r.definitions.map((d) => d.meaning), ...quotes.map((q) => q.text), ...(r.interactive?.readings.map((x) => x.conclusion) ?? [])]) expect(md).toContain(t);
  });
  it("keeps the slide that lost, and says what replaced it", () => expect(topicRecord("test").sources.flatMap((s) => s.quotes)).toContainEqual({ id: "K3.1", text: "A test needs at least 200 clicks.", replacedBy: "K1.2" }));
  it("describes the slider only where there is one", () => expect(CAPABILITIES.filter((c) => topicRecord(c.id).interactive).map((c) => c.id)).toEqual(["test"]));
});

it("experience prototype makes no network call and never injects markup", () => {
  const src = ["main", "logic", "corpus", "flow", "topic"].map((f) => readFileSync(`prototypes/experience/${f}.ts`, "utf8")).join("\n");
  expect(src).not.toMatch(/fetch\(|XMLHttpRequest|innerHTML|localStorage|sessionStorage|document\.cookie/);
});
