import { describe, expect, it } from "vitest";
import { ANSWERS, CLAIMS, GAPS, MEANINGS, NOT_YET } from "../prototypes/experience/corpus";
import { ask, ideasIn, missed } from "../prototypes/experience/logic";
import { ANSWERED_BY, IDEA_OF, FILLER } from "../prototypes/experience/wording";
import { HELD_BACK } from "./questions-held-back";
import { QUESTIONS, TRAPS, type Asked } from "./questions";

const got = (q: string) => { const a = ask(q); return a.ok ? a.lead.id : ""; };
const mark = ({ q, want }: Asked) => { const id = got(q); return id ? (want.includes(id) ? "right" : "wrong") : want.length ? "honest miss" : "right"; };

for (const [group, asked] of Object.entries(QUESTIONS))
  describe(`question box: ${group}`, () => {
    it.each(asked.map((a) => [a.q, a] as const))("%s", (_, a) => expect(`${mark(a)}: ${got(a.q)}`).toBe(`right: ${a.want.length ? got(a.q) || "an answer" : ""}`));
  });

describe("question box: the questions held back until the matching was finished", () => {
  it.each(HELD_BACK.map((a) => [a.q, a] as const))("never answers a different question: %s", (_, a) => expect(mark(a)).not.toBe("wrong"));
  // The two it misses are left as they were found. Fixing them would turn this into one more set it was built for.
  it("misses two", () => expect(HELD_BACK.filter((a) => mark(a) === "honest miss").map((a) => a.q)).toEqual(["How quickly can you tell me which number is right?", "What do you need from me before a test?"]));
});

describe("question box: what a miss may claim", () => {
  const says = (q: string) => { const a = ask(q); return a.ok ? a.lead.id : missed(a); };
  // Each of these is answered by a line on file that the matching doesn't reach.
  it.each(["How many readers saw each page?", "How many readers was each page shown to?", "How long did setup take?", "How many readers did the old page send?", "What is the most common request?", "Is a sale inside the window lost?", "Who decides changes to a number?", "What did the 2024 slide say?", ...HELD_BACK.filter((a) => mark(a) === "honest miss").map((a) => a.q)])("on file, so it can't say nobody wrote it down: %s", (q) => expect(says(q)).toBe("I couldn't find that."));
  // They share words with a listed gap and ask about something else. Nobody checked those, so they can't be called one.
  it.each(["Does the page cost us sales?", "Does it pay to change a page?", "Why does the return window matter?", "When did people return to the page?", "How long until readers return to the page?", "Why do the owners differ?", "Which store pays the most after a change?", "When was the last return?"])("not a listed gap, so it can't say nobody wrote it down: %s", (q) => expect(says(q)).toBe("I couldn't find that."));
  it("knows each listed gap in its own words", () => { for (const [q, gap] of [["Is there a payout-change rule?", GAPS.test], ["What are the return windows?", GAPS.kept], ["What does a rebuild cost?", GAPS.next], ["Who settles a tie?", GAPS.number]] as const) expect(ask(q), q).toMatchObject({ ok: false, gap }); });
  it("still says so for a gap somebody checked", () => { for (const { q } of QUESTIONS["information that is missing"].slice(0, 16)) expect(says(q), q).toBe("Nobody wrote that down."); });
  it("says what happens to a sale still inside the window", () => expect(says("What happens to a sale still inside the return window?")).toBe("M2"));
  it("never says no document has a word that a title does", () => expect(ask("What did the 2024 slide say?")).toMatchObject({ missing: [] }));
});

describe("question box: how it decides", () => {
  it.each(TRAPS.map((t) => t.q))("doesn't answer: %s", (q) => expect(got(q)).toBe(""));
  it("covers at least 40 questions in four groups", () => { expect(Object.keys(QUESTIONS)).toHaveLength(4); expect(Object.values(QUESTIONS).flat().length).toBeGreaterThanOrEqual(40); });
  it("only ever says a line that is on file, word for word", () => {
    const said = new Set([...ANSWERS, ...NOT_YET, ...CLAIMS, ...MEANINGS].map((l) => l.text));
    for (const { q } of Object.values(QUESTIONS).flat()) { const a = ask(q); if (a.ok) expect(said.has(a.lead.text), q).toBe(true); }
  });
  it("can reach every fact", () => expect([...new Set(ANSWERED_BY.map(([id]) => id))].sort()).toEqual([...ANSWERS, ...NOT_YET, ...CLAIMS, ...MEANINGS].map((l) => l.id).sort()));
  it("one word it can't place is enough to stop it answering", () => { expect(got("Did the new page work?")).toBe("A1"); expect(got("Did the new page work in Paris?")).toBe(""); });
  it("never gives 500 clicks or 200 without the other", () => { for (const { q } of QUESTIONS["sources that conflict"].slice(0, 7)) { const a = ask(q); expect(a.ok && `${a.lead.text} ${a.lead.note}`).toMatch(/500.*200/); } });
  it("reads each word one way", () => { for (const w of FILLER) expect(IDEA_OF.has(w), w).toBe(false); expect([...ideasIn("How long is each store's return window?").ideas]).toEqual(["HOWLONG", "STORE", "RETURN", "WINDOW"]); });
});
