import { describe, expect, it } from "vitest";
import { ANSWERS, CAPABILITIES, GAPS, lineById, SOURCES, type Source } from "../prototypes/experience/corpus";
import { closest, MOST } from "../prototypes/experience/closest";
import { OTHERS } from "../prototypes/experience/flow";
import { ask } from "../prototypes/experience/logic";
import { MAY_NOT, recordOf, replyTo, WORKS, type Kind } from "../prototypes/experience/reply";
import { HELD_BACK } from "./questions-held-back";
import { QUESTIONS, TRAPS } from "./questions";
import { SECOND_SET } from "./questions-second-set";

/** On file, reported as refused. The box still can't answer them. Each one now shows a line that covers it. */
const REPORTED: [q: string, lines: string[]][] = [
  ["What almost ruined the chart test?", ["K5.3"]], ["Who changes the numbers?", ["K4.3"]], ["Why do requests get stuck?", ["K6.3", "K6.1"]], ["How long did the last test take?", ["K5.2"]],
  ["Why not compare last month to this month?", ["K1.3"]], ["Does a higher payout earn us more?", ["K1.5"]], ["Can I trust the 200 number?", ["K3.1"]],
];
/** More that are on file in words the matching doesn't reach. Used while building the search, so they say nothing about new questions. */
const TUNED: [q: string, lines: string[]][] = [
  ["How many readers saw each page?", ["K5.4"]], ["How many readers was each page shown to?", ["K5.4"]], ["How long did setup take?", ["K5.2"]], ["How many readers did the old page send?", ["K5.1"]], ["What is the most common request?", ["K6.1"]],
  ["Is a sale inside the window lost?", ["K4.2"]], ["Who decides changes to a number?", ["K4.3"]], ["What did the 2024 slide say?", ["K3.1"]], ["How quickly can you tell me which number is right?", ["K6.2"]], ["What do you need from me before a test?", ["K1.1", "K1.3", "K3.2"]],
];
const OFF_TOPIC = ["What is the weather in Paris?", "Where is the bathroom?", "What is for lunch today?", "Tell me a joke", "What is our parental leave policy?", "How tall is the Eiffel Tower?"];
const gaps = QUESTIONS["information that is missing"].slice(0, 16).map((a) => a.q);
const EVERY = [...Object.values(QUESTIONS).flat(), ...TRAPS, ...HELD_BACK].map((a) => a.q).concat(REPORTED.map(([q]) => q), TUNED.map(([q]) => q), OFF_TOPIC);
const near = (q: string) => closest(q).map((n) => n.line.id);

describe("closest lines", () => {
  it.each([...REPORTED, ...TUNED])("on file: %s", (q, lines) => {
    const r = replyTo(q);
    expect(r).toMatchObject({ kind: "closest lines", headline: "I couldn't find that.", detail: [MAY_NOT] });
    expect(near(q).some((id) => lines.includes(id)), near(q).join(" ")).toBe(true);
  });
  it.each(OFF_TOPIC)("off topic, so it offers a question that works: %s", (q) => expect(replyTo(q)).toMatchObject({ kind: "no match", headline: "I couldn't find that.", instead: WORKS }));
  it("offers a question that does work", () => expect(ask(WORKS).ok).toBe(true));
  it("shows three at most, word for word from a document", () => {
    for (const q of EVERY) { const n = closest(q); expect(n.length, q).toBeLessThanOrEqual(MOST); for (const { line, source } of n) expect(lineById.get(line.id)).toMatchObject({ text: line.text, source: { id: source.id } }); }
  });
  it("finds a line in a document added later, without anything else being changed", () => {
    const later: Source = { id: "K8", title: "Notes from the photo team", kind: "Meeting notes", date: "2026-11-02", lines: [{ id: "K8.1", text: "The camera broke in October, so the bedroom photos are borrowed." }] };
    expect(closest("Why are the bedroom photos borrowed?")).toEqual([]);
    expect(closest("Why are the bedroom photos borrowed?", [...SOURCES, later]).map((n) => n.line.id)).toEqual(["K8.1"]);
    expect(closest("Why are the bedroom photos borrowed?", [])).toEqual([]);
  });
  it("copes with nothing to look for", () => { for (const q of ["", "the of and", "???"]) expect(closest(q)).toEqual([]); });
});

describe("the five replies", () => {
  const kinds: [Kind, string][] = [["answered", "How long does a page test take?"], ["sources disagree", "How small is too small for a test?"], ["known gap", "When does the return window close?"], ["closest lines", "Who changes the numbers?"], ["no match", "What is the weather in Paris?"]];
  it.each(kinds)("%s: what is shown, spoken and saved agree", (kind, q) => {
    const r = replyTo(q), record = recordOf(q, r);
    expect(r.kind).toBe(kind);
    expect(record.reply).toBe(kind);
    expect(record.question).toBe(q);
    expect(record.says).toBe(r.spoken);
    for (const s of [r.headline, ...r.detail]) expect(r.spoken).toContain(s);
    if (r.lead) { expect(record.answer).toBe(r.headline); expect(record.sources).toHaveLength(r.lead.cites.length); } else { expect(record.answer).toBeNull(); expect(record).not.toHaveProperty("sources"); }
    expect(record.closest?.lines.map((l) => l.quote)).toEqual(r.near?.map((n) => n.line.text));
  });
  it("only an answer the strict rules found is ever given as one", () => {
    for (const q of EVERY) { const a = ask(q), r = replyTo(q); expect(!!r.lead, q).toBe(a.ok); expect(recordOf(q, r).answer !== null, q).toBe(a.ok); if (r.near) expect(r.detail, q).toContain(MAY_NOT); }
  });
  it("says nobody wrote it down for a published gap and nothing else, on the page, aloud and in the record", () => {
    for (const q of EVERY) {
      const r = replyTo(q), all = JSON.stringify([r.headline, r.detail, r.spoken, recordOf(q, r)]);
      if (r.kind === "known gap") { expect(Object.values(GAPS), q).toContain(r.detail[0]); expect(all).toContain("Nobody wrote that down."); } else if (!r.lead) expect(all, q).not.toMatch(/nobody (has )?(wrote|written)/i);
    }
    for (const q of gaps) expect(replyTo(q).kind, q).toBe("known gap");
    for (const [q] of [...REPORTED, ...TUNED]) expect(replyTo(q).kind, q).not.toBe("known gap");
  });
  it("speaks a disagreement as well as showing it", () => expect(replyTo("How small is too small for a test?").spoken).toMatch(/Two documents disagreed\. A 2024 slide said 200\./));
  it("says so when a closest line has been replaced", () => {
    const r = replyTo("Can I trust the 200 number?"), old = recordOf("", r).closest!.lines.find((l) => l.quote === "A test needs at least 200 clicks.");
    expect(old!.replacedBy).toContain("Under 500 clicks");
  });
});

describe("starter questions", () => {
  it("gives a real answer to three of the four, and calls the other one a gap", () => {
    expect(CAPABILITIES).toHaveLength(4);
    for (const c of CAPABILITIES) expect(/^No result is on file/.test(ANSWERS.find((a) => a.cap === c.id)!.text), c.question).toBe(!!c.gap);
    expect(CAPABILITIES.filter((c) => c.gap).map((c) => c.gap)).toEqual(["A gap: no result on file yet"]);
  });
  it("means the same thing typed into the question box", () => { for (const c of CAPABILITIES) { const a = ask(c.question); expect(a.ok && a.lead.id, c.question).toBe(ANSWERS.find((x) => x.cap === c.id)!.id); } });
  it("still says no result is on file for which page to fix", () => { const a = ask("Which page should we fix next?"); expect(a.ok && a.lead.text).toMatch(/^No result is on file yet/); });
});

it("offers the other two apps by name, so each fits on one line", () => expect(OTHERS.map((o) => o[1])).toEqual(["QueryForge", "ProductFoundry"]));

describe("the second held-back set, run once after the search was finished", () => {
  const of = (kind: string) => SECOND_SET.filter((s) => s.kind === kind), kinds = (kind: string) => of(kind).map((s) => replyTo(s.q).kind);
  it("gives no wrong answer", () => { for (const s of SECOND_SET) { const r = replyTo(s.q); if (r.lead) expect(s.want, s.q).toContain(r.lead.id); } });
  it("never says nobody wrote down something that is on file", () => expect(kinds("on file")).not.toContain("known gap"));
  // Left as they were found. Fixing them would turn this into one more set the search was built for.
  it("shows a right line for 13 of the 16 on file, and misses three", () => expect(of("on file").filter((s) => !near(s.q).some((id) => s.lines.includes(id))).map((s) => s.q)).toEqual(["How big was the audience for each version?", "What do people ask your team for most often?", "Is 25 people enough to say anything?"]));
  it("shows lines that don't help for five of six not on file, and two of six off topic", () => expect([kinds("not on file"), kinds("off topic")].map((k) => k.filter((x) => x === "closest lines").length)).toEqual([5, 2]));
});
