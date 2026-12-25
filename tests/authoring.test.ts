import { describe, expect, it } from "vitest";
import { MIN_COMMENT } from "../src/core/workflow";
import { APPROVER, compare, decide, dropped, historyRecord, inForce, knowledge, linesOf, may, PREPARED, PROPOSER, start, trail, undo, type Choice, type State } from "../prototypes/experience/authoring";
import { closest } from "../prototypes/experience/closest";
import { CLAIMS, GAPS, SOURCES } from "../prototypes/experience/corpus";
import { claimAgainst, DOCUMENTS, PROPOSALS, SAME_QUESTIONS } from "../prototypes/experience/documents";
import { ask, BASE } from "../prototypes/experience/logic";
import { recordOf, replyTo } from "../prototypes/experience/reply";
import { HELD_BACK } from "./questions-held-back";
import { QUESTIONS, TRAPS } from "./questions";
import { SECOND_SET } from "./questions-second-set";

const [WINDOW, REFUND, REVIEWED, PAYOUT] = SAME_QUESTIONS as [string, string, string, string];
const EVERY = [...SAME_QUESTIONS, ...Object.values(QUESTIONS).flat().map((a) => a.q), ...TRAPS.map((a) => a.q), ...HELD_BACK.map((a) => a.q), ...SECOND_SET.map((a) => a.q)];
const WHY = "It isn't what the line says.";
const did = (s: State, id: string, c: Choice) => { const r = decide(s, id, c); if (!r.ok) throw new Error(r.reason); return r.value; };
const undone = (s: State, id: string) => { const r = undo(s, id); if (!r.ok) throw new Error(r.reason); return r.value; };
const refused = (s: State, id: string, c: Choice) => { const r = decide(s, id, c); return r.ok ? "allowed" : r.reason; };
const answers = (s: State) => { const k = knowledge(inForce(s)); return EVERY.map((q) => JSON.stringify(recordOf(q, replyTo(q, k), k))); };
const published = EVERY.map((q) => JSON.stringify(recordOf(q, replyTo(q))));
const approveAll = () => did(did(did(start(), "P1", { do: "approve" }), "P2", { do: "approve" }), "P4", { do: "replace" });
const rejectAll = () => PROPOSALS.reduce((s, p) => did(s, p.id, { do: "reject", reason: WHY }), start());

describe("authoring: the documents", () => {
  it("are two, and share no line with the published ones", () => {
    expect(DOCUMENTS).toHaveLength(2);
    const old = new Set(SOURCES.flatMap((s) => [s.id, ...s.lines.map((l) => l.id)]));
    for (const d of DOCUMENTS) for (const id of [d.id, ...d.lines.map((l) => l.id)]) expect(old.has(id)).toBe(false);
  });
  it("hold one fact that is subtly wrong, one with no line, and one that disagrees with a published fact", () => {
    expect(PROPOSALS.filter((p) => dropped(p.text, linesOf(p)).length).map((p) => p.id)).toEqual(["P2"]);
    expect(dropped(PROPOSALS[1]!.text, linesOf(PROPOSALS[1]!))).toEqual(["usually"]);
    expect(PROPOSALS.filter((p) => !linesOf(p).length).map((p) => p.id)).toEqual(["P3"]);
    expect(PROPOSALS.filter((p) => p.against).map((p) => p.against)).toEqual(["C24"]);
  });
  it("say where the two differ in words both facts use", () => { for (const p of PROPOSALS.filter((x) => x.against)) { expect(claimAgainst(p).text.toLowerCase()).toContain(p.differs!.old.toLowerCase()); expect(p.text.toLowerCase()).toContain(p.differs!.new.toLowerCase()); } });
});

describe("authoring: before anything is approved", () => {
  it("changes no answer, to any question in any test set", () => { expect(answers(start())).toEqual(published); expect(knowledge(inForce(start()))).toBe(BASE); });
  it("can't find a line of a document nobody has approved", () => { for (const n of closest("100 nights to return a mattress, counted from delivery")) expect(n.source.id).not.toBe("K8"); });
  it("finds only the approved line, not the rest of its document", () => {
    const k = knowledge(inForce(did(start(), "P2", { do: "approve" })));
    expect(k.lines.has("K8.2")).toBe(true);
    for (const id of ["K8.1", "K8.3", "K9.1"]) expect(k.lines.has(id), id).toBe(false);
  });
});

describe("authoring: approve", () => {
  it("closes the gap, and quotes the line", () => {
    const s = did(start(), "P1", { do: "approve" }), c = compare(s, WINDOW);
    expect(c.before).toMatchObject({ kind: "known gap", detail: [GAPS.kept] });
    expect(c.after).toMatchObject({ kind: "answered", headline: PROPOSALS[0]!.text });
    expect(c.change).toBe("Gap closed");
    expect(recordOf(WINDOW, c.after, c.k).sources).toEqual([{ title: "Email from the partnerships lead", date: "2026-11-30", quote: DOCUMENTS[0]!.lines[0]!.text }]);
  });
  it.each(["How long is each store's return window?", "How many days do people have to send a mattress back?", "How long can people return a mattress?", "How many nights do people have to return a mattress?"])("answers it in other words: %s", (q) => { const a = ask(q, knowledge(inForce(did(start(), "P1", { do: "approve" })))); expect(a.ok && a.lead.id).toBe("P1"); });
  it("no longer says nobody wrote down a gap that is closed", () => { const k = knowledge(inForce(did(start(), "P1", { do: "approve" }))); for (const q of EVERY) expect(replyTo(q, k).spoken, q).not.toContain(GAPS.kept); });
  it("lets the wrong one through, because meaning is for a person to judge", () => { const s = did(start(), "P2", { do: "approve" }); expect(compare(s, REFUND)).toMatchObject({ change: "New answer", after: { headline: "The refund always arrives within ten days." } }); });
  it("never turns into an answer to a different question", () => {
    const k = knowledge(inForce(approveAll())), now = EVERY.filter((q) => { const a = ask(q, k); return a.ok && /^P/.test(a.lead.id); });
    expect([...new Set(now)].sort()).toEqual([WINDOW, REFUND, REVIEWED, "How long is each store's return window?", "How many days do people have to send a mattress back?", "How long can people return a mattress?", ...EVERY.filter((q) => { const a = ask(q); return a.ok && a.lead.id === "C24"; })].filter((q, i, all) => all.indexOf(q) === i).sort());
  });
  it("changes no answer that was already given, except the one it replaced", () => {
    const k = knowledge(inForce(approveAll()));
    for (const q of EVERY) { const was = ask(q); if (was.ok && was.lead.id !== "C24") expect(recordOf(q, replyTo(q, k), k), q).toEqual(recordOf(q, replyTo(q))); }
  });
});

describe("authoring: a fact with no line", () => {
  it.each<Choice>([{ do: "approve" }, { do: "edit", text: "Most people decide in a month.", reason: WHY }, { do: "replace" }, { do: "both" }])("can't be approved by $do", (c) => { const s = start(); expect(refused(s, "P3", c)).toBe("No line says this, so it can't be approved."); expect(s.decided).toEqual({}); });
  it("can be rejected", () => expect(did(start(), "P3", { do: "reject", reason: WHY }).decided.P3!.outcome).toBe("rejected"));
  it("doesn't count a line its document doesn't have", () => expect(refused(start([{ ...PROPOSALS[0]!, cites: ["K8.9"] }]), "P1", { do: "approve" })).toMatch(/^No line says this/));
  it("never reaches an answer, even if a decision were forced in", () => expect(inForce({ ...start(), decided: { P3: { outcome: "approved", text: "x", at: "", who: "" } } })).toEqual([]));
});

describe("authoring: edit and reject", () => {
  const FIXED = "The refund usually arrives within ten days.";
  it("uses the edited words, and keeps the old ones in the history", () => {
    const s = did(start(), "P2", { do: "edit", text: ` ${FIXED} `, reason: WHY });
    expect(compare(s, REFUND).after.headline).toBe(FIXED);
    expect(s.history.at(-1)).toMatchObject({ did: "edited", text: FIXED, was: PROPOSALS[1]!.text, reason: WHY, who: APPROVER.name });
    expect(dropped(FIXED, linesOf(PROPOSALS[1]!))).toEqual([]);
  });
  it.each<[string, Choice]>([["edit", { do: "edit", text: FIXED, reason: "" }], ["reject", { do: "reject", reason: "" }]])("needs a reason of ten letters: %s", (_, c) => {
    expect(MIN_COMMENT).toBe(10);
    for (const reason of ["", "too short", " ".repeat(12), "123456789 "]) expect(refused(start(), "P2", { ...c, reason } as Choice)).toBe("Give a reason of 10 letters or more.");
    expect(refused(start(), "P2", { ...c, reason: "1234567890" } as Choice)).toBe("allowed");
  });
  it("refuses an edit that is empty or changes nothing", () => { expect(refused(start(), "P2", { do: "edit", text: "  ", reason: WHY })).toMatch(/can't be empty/); expect(refused(start(), "P2", { do: "edit", text: PROPOSALS[1]!.text, reason: WHY })).toMatch(/^Change the fact first/); });
  it("rejecting everything changes nothing", () => { const s = rejectAll(); expect(Object.keys(s.decided)).toHaveLength(PROPOSALS.length); expect(answers(s)).toEqual(published); for (const q of SAME_QUESTIONS) expect(compare(s, q).because).toEqual([]); });
});

describe("authoring: the conflict", () => {
  const old = CLAIMS.find((c) => c.id === "C24")!;
  it("replaces the old fact, and still says what it was", () => {
    const c = compare(did(start(), "P4", { do: "replace" }), REVIEWED);
    expect(c.before.headline).toBe(old.text);
    expect(c.after).toMatchObject({ kind: "sources disagree", headline: PROPOSALS[3]!.text });
    expect(c.after.spoken).toContain(old.text);
    expect(closest("Who changes the numbers?", c.k.sources).find((n) => n.line.id === "K4.3")!.replacedBy!.id).toBe("K9.1");
  });
  it("keeps the replaced fact in the history", () => expect(did(start(), "P4", { do: "replace" }).history.at(-1)).toMatchObject({ did: "replaced", text: PROPOSALS[3]!.text, was: old.text }));
  it("keeps both, and shows that they disagree", () => {
    const c = compare(did(start(), "P4", { do: "both" }), REVIEWED), record = recordOf(REVIEWED, c.after, c.k);
    expect(c).toMatchObject({ change: "Now shows both", after: { kind: "sources disagree", headline: "Two documents disagree. Nobody has settled it." } });
    for (const t of [old.text, PROPOSALS[3]!.text]) { expect(c.after.spoken).toContain(t); expect(record.disagreement).toContain(t); }
    expect(record.sources!.map((x) => x.title)).toEqual(["What our numbers mean", "Notes from the numbers meeting"]);
    expect(closest("Who changes the numbers?", c.k.sources).find((n) => n.line.id === "K4.3")!.replacedBy).toBeUndefined();
  });
  it("keeps the old one, which needs a reason", () => { expect(refused(start(), "P4", { do: "reject", reason: "no" })).toMatch(/^Give a reason/); expect(answers(did(start(), "P4", { do: "reject", reason: WHY }))).toEqual(published); });
  it("has to be settled, not just approved, and nothing else can be settled", () => { expect(refused(start(), "P4", { do: "approve" })).toMatch(/disagrees with an older fact/); for (const x of ["replace", "both"] as const) expect(refused(start(), "P1", { do: x })).toMatch(/no older fact/); });
});

describe("authoring: undo", () => {
  it.each<[string, Choice]>([["P1", { do: "approve" }], ["P2", { do: "edit", text: "Refunds take ten days.", reason: WHY }], ["P3", { do: "reject", reason: WHY }], ["P4", { do: "replace" }], ["P4", { do: "both" }], ["P4", { do: "reject", reason: WHY }]])("%s, after %o, gives back every earlier answer and keeps the history", (id, c) => {
    const s = did(start(), id, c), back = undone(s, id);
    expect(answers(back)).toEqual(published);
    expect(back.decided).toEqual({});
    expect(back.history.slice(0, -1)).toEqual(s.history);
    expect(back.history.at(-1)).toMatchObject({ did: "undone", fact: id });
    expect(may(back, id, "reject").allowed).toBe(true);
  });
  it("leaves the other approvals alone", () => expect(answers(undone(did(did(start(), "P1", { do: "approve" }), "P4", { do: "both" }), "P4"))).toEqual(answers(did(start(), "P1", { do: "approve" }))));
  it("needs something to undo", () => expect(undo(start(), "P1").ok).toBe(false));
});

describe("authoring: who, when and why", () => {
  it("lets only the reviewer decide", () => { expect(decide(start(), "P1", { do: "approve" }, PROPOSER).ok).toBe(false); expect(undo(did(start(), "P1", { do: "approve" }), "P1", PROPOSER).ok).toBe(false); expect(PROPOSER.name).not.toBe(APPROVER.name); });
  it("decides once, until it is undone", () => expect(refused(did(start(), "P1", { do: "approve" }), "P1", { do: "reject", reason: WHY })).toMatch(/Undo it first/));
  it("names the approval behind every changed answer, and nothing else", () => {
    const s = approveAll();
    expect(SAME_QUESTIONS.map((q) => compare(s, q).because.map((f) => f.proposal.id))).toEqual([["P1"], ["P2"], ["P4"], []]);
    for (const [i, q] of EVERY.entries()) { const c = compare(s, q); expect(c.because.length > 0, q).toBe(JSON.stringify(recordOf(q, c.after, c.k)) !== published[i]); }
  });
  it("doesn't call different closest lines a new answer", () => { const c = compare(did(start(), "P1", { do: "approve" }), REFUND); expect(c).toMatchObject({ change: "New lines to check", after: { kind: "closest lines" } }); expect(c.because.map((f) => f.proposal.id)).toEqual(["P1"]); });
  it("closes one gap and leaves one open", () => { const s = approveAll(); expect(SAME_QUESTIONS.map((q) => compare(s, q).change)).toEqual(["Gap closed", "New answer", "Changed", "Still a gap"]); expect(compare(s, PAYOUT).after.detail).toEqual([GAPS.test]); });
  it("never changes a state it was given, or a time already used", () => {
    const s = start(), copy = JSON.stringify(s), later = approveAll();
    did(s, "P1", { do: "approve" });
    expect(JSON.stringify(s)).toBe(copy);
    expect(new Set(later.history.map((h) => h.at)).size).toBe(later.history.length);
  });
  it("records who proposed, who approved and what replaced what", () => {
    const r = historyRecord(approveAll(), SAME_QUESTIONS);
    expect(PREPARED).toBe("Prepared for this demo, not extracted by AI.");
    expect(r.about).toMatch(/not extracted by AI.*Alex Author and Riley Reviewer are made up/);
    expect(r.facts.map((f) => [f.fact, f.status, f.proposedBy, f.decidedBy])).toEqual([["P1", "approved", "Alex Author", "Riley Reviewer"], ["P2", "approved", "Alex Author", "Riley Reviewer"], ["P3", "waiting", "Alex Author", undefined], ["P4", "replaced", "Alex Author", "Riley Reviewer"]]);
    expect(r.answers.map((a) => a.because)).toEqual([["P1"], ["P2"], ["P4"], []]);
  });
});

describe("authoring: how far a fact got", () => {
  const states = (s: State, q: string) => trail(s, q)?.stops.map((x) => x.state).join(" ");
  it("stops where it stopped", () => {
    expect(states(start(), WINDOW)).toBe("done done waiting waiting");
    expect(states(approveAll(), WINDOW)).toBe("done done done done");
    expect(states(rejectAll(), WINDOW)).toBe("done done stopped stopped");
    expect(states(undone(approveAll(), "P1"), WINDOW)).toBe("done done waiting waiting");
    expect(states(did(start(), "P4", { do: "both" }), REVIEWED)).toBe("done done done done");
    expect(states(approveAll(), PAYOUT)).toBe("stopped waiting waiting waiting");
    expect(trail(approveAll(), PAYOUT)!.proposal).toBeUndefined();
  });
  it("reaches the answer exactly when the answer is that fact, for every question and four sets of decisions", () => {
    for (const s of [start(), approveAll(), rejectAll(), did(start(), "P4", { do: "both" })]) for (const q of EVERY) {
      const t = trail(s, q), lead = compare(s, q).after.lead, all = t?.stops.every((x) => x.state === "done") ?? false;
      expect(all, q).toBe(!!lead && PROPOSALS.some((p) => p.id === lead.id));
      if (all) expect(t!.proposal!.id, q).toBe(lead!.id);
    }
  });
  it("never follows a fact with no line behind it", () => { for (const q of EVERY) expect(trail(start(), q)?.proposal?.id).not.toBe("P3"); });
});
