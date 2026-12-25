import { MIN_COMMENT, PERSONAS, tick, type Gate } from "../../src/core/workflow";
import type { Persona, Result } from "../../src/core/types";
import type { Line, Said } from "./corpus";
import { claimAgainst, DOCUMENTS, PROPOSALS, type Proposal } from "./documents";
import { BASE, know, type Knowledge } from "./logic";
import { recordOf, replyTo, type Reply } from "./reply";

/**
 * How a proposed fact becomes an answer. No screen and no saving: every step takes a state and gives back a new one.
 * The people, the clock and the ten-letter reason are the first version's own (src/core/workflow.ts).
 */
export const PROPOSER = PERSONAS.find((p) => p.role === "author")!;
export const APPROVER = PERSONAS.find((p) => p.role === "reviewer")!;
export const PREPARED = "Prepared for this demo, not extracted by AI.";
export const ROLES = `${PROPOSER.name} and ${APPROVER.name} are made up.`;

/** "both" keeps the old fact and the new one, and shows that they disagree. */
export type Choice = { do: "approve" } | { do: "edit"; text: string; reason: string } | { do: "reject"; reason: string } | { do: "replace" } | { do: "both" };
export type Outcome = "approved" | "edited" | "rejected" | "replaced" | "kept both";
export type Happened = "proposed" | Outcome | "undone";
export interface Entry { at: string; who: string; role: string; did: Happened; fact: string; /** What the fact said at that moment. */ text: string; line: string | null; from: string; reason?: string; /** What an edit changed, or what a new fact replaced or sits beside. */ was?: string }
export interface Decided { outcome: Outcome; text: string; at: string; who: string; reason?: string }
export interface State { now: string; proposals: Proposal[]; decided: Record<string, Decided>; /** Only ever added to. */ history: Entry[] }

const docOf = (p: Proposal) => DOCUMENTS.find((d) => d.id === p.doc)!;
/** The lines a fact came from. One that isn't in its document doesn't count. */
export const linesOf = (p: Proposal): Line[] => p.cites.flatMap((id) => docOf(p).lines.filter((l) => l.id === id));
const find = (s: State, id: string) => s.proposals.find((p) => p.id === id);

function log(s: State, p: Proposal, who: Persona, did: Happened, text: string, more: Pick<Entry, "reason" | "was"> = {}): State {
  const now = tick(s.now);
  return { ...s, now, history: [...s.history, { at: now, who: who.name, role: who.role, did, fact: p.id, text, line: linesOf(p).map((l) => l.text).join(" ") || null, from: docOf(p).title, ...more }] };
}
export const start = (proposals: Proposal[] = PROPOSALS): State => proposals.reduce((s, p) => log(s, p, PROPOSER, "proposed", p.text), { now: "2026-12-01T09:00:00Z", proposals, decided: {}, history: [] } as State);

const no = (reason: string): Gate => ({ allowed: false, reason });
/** Whether `who` may decide this fact this way, and if not, why. */
export function may(s: State, id: string, choice: Choice["do"], who: Persona = APPROVER): Gate {
  const p = find(s, id);
  if (!p) return no("There is no such fact.");
  if (who.role !== "reviewer") return no(`Only ${APPROVER.name} can decide.`);
  if (s.decided[id]) return no("This one is decided. Undo it first.");
  if (choice === "reject") return { allowed: true, reason: "" };
  if (!linesOf(p).length) return no("No line says this, so it can't be approved.");
  if (p.against && (choice === "approve" || choice === "edit")) return no("This one disagrees with an older fact. Settle that first.");
  if (!p.against && (choice === "replace" || choice === "both")) return no("There is no older fact to settle.");
  return { allowed: true, reason: "" };
}

const DID: Record<Choice["do"], Outcome> = { approve: "approved", edit: "edited", reject: "rejected", replace: "replaced", both: "kept both" };
export const NEEDS_REASON = `Give a reason of ${MIN_COMMENT} letters or more.`;
export function decide(s: State, id: string, c: Choice, who: Persona = APPROVER): Result<State> {
  const gate = may(s, id, c.do, who);
  if (!gate.allowed) return { ok: false, reason: gate.reason };
  const p = find(s, id)!, text = c.do === "edit" ? c.text.trim() : p.text;
  if (c.do === "edit" && !text) return { ok: false, reason: "The fact can't be empty." };
  if (c.do === "edit" && text === p.text) return { ok: false, reason: "Change the fact first, or approve it as it is." };
  const reason = "reason" in c ? c.reason.trim() : undefined;
  if (reason !== undefined && reason.length < MIN_COMMENT) return { ok: false, reason: NEEDS_REASON };
  const was = c.do === "edit" ? p.text : c.do === "replace" || c.do === "both" ? claimAgainst(p).text : undefined;
  const next = log(s, p, who, DID[c.do], text, { ...(reason && { reason }), ...(was && { was }) });
  return { ok: true, value: { ...next, decided: { ...s.decided, [id]: { outcome: DID[c.do], text, at: next.now, who: who.name, ...(reason && { reason }) } } } };
}
/** Takes a decision back. The fact waits again, and the history keeps both steps. */
export function undo(s: State, id: string, who: Persona = APPROVER): Result<State> {
  const p = find(s, id), d = s.decided[id];
  if (!p || !d) return { ok: false, reason: "There is nothing to undo." };
  if (who.role !== "reviewer") return { ok: false, reason: `Only ${APPROVER.name} can decide.` };
  const { [id]: _, ...decided } = s.decided;
  return { ok: true, value: { ...log(s, p, who, "undone", d.text), decided } };
}

export interface InForce { proposal: Proposal; decided: Decided }
/** The approved facts. Anything waiting, rejected or without a line is not here, and only what is here can reach an answer. */
export const inForce = (s: State): InForce[] => s.proposals.flatMap((proposal) => { const decided = s.decided[proposal.id]; return decided && decided.outcome !== "rejected" && linesOf(proposal).length ? [{ proposal, decided }] : []; });

/** The published knowledge plus these approved facts. With none, it is the published knowledge itself. */
export function knowledge(facts: InForce[]): Knowledge {
  if (!facts.length) return BASE;
  let { sources, rules } = BASE;
  const said = new Map(BASE.said), gaps = { ...BASE.gaps };
  // Only the lines that back an approved fact can be found. The rest of the document hasn't been checked.
  for (const doc of DOCUMENTS) {
    const cited = new Set(facts.filter((f) => f.proposal.doc === doc.id).flatMap((f) => f.proposal.cites)), lines = doc.lines.filter((l) => cited.has(l.id));
    if (lines.length) sources = [...sources, { ...doc, lines }];
  }
  for (const { proposal: p, decided: d } of facts) {
    const fact: Said = { id: p.id, cap: p.cap, text: d.text, cites: p.cites };
    if (p.closes) delete gaps[p.closes];
    if (p.against) {
      const old = claimAgainst(p), oldDoc = BASE.lines.get(old.cites[0]!)!.source;
      said.delete(old.id);
      if (d.outcome === "replaced") {
        fact.note = `The older one, “${oldDoc.title}”, said: “${old.text}”`;
        sources = sources.map((s) => ({ ...s, lines: s.lines.map((l) => (old.cites.includes(l.id) ? { ...l, supersededBy: p.cites[0]! } : l)) }));
      } else Object.assign(fact, { text: "Two documents disagree. Nobody has settled it.", cites: [...old.cites, ...p.cites], sides: [`“${oldDoc.title}” says: “${old.text}”`, `“${docOf(p).title}” says: “${d.text}”`] });
      rules = rules.map((r) => (r.id === old.id ? { ...r, id: p.id } : r));
    }
    said.set(p.id, fact);
    rules = [...rules, ...p.rules.map((r) => ({ ...r, id: p.id }))];
  }
  return know(sources, [...said.values()], rules, gaps);
}

export type Change = "Gap closed" | "Still a gap" | "New answer" | "Now shows both" | "Changed" | "New lines to check" | "No change";
export interface Compared { question: string; before: Reply; after: Reply; k: Knowledge; change: Change; /** The approvals that made the difference. Empty when nothing changed. */ because: InForce[] }
/** The same question, before any decision and after all of them. */
export function compare(s: State, question: string): Compared {
  const facts = inForce(s), k = knowledge(facts), before = replyTo(question), after = replyTo(question, k);
  const all = (kn: Knowledge) => JSON.stringify(recordOf(question, replyTo(question, kn), kn)), now = all(k);
  if (now === all(BASE)) return { question, before, after, k, because: [], change: after.kind === "known gap" ? "Still a gap" : "No change" };
  // An approval made the difference if taking just that one away gives a different reply.
  const each = facts.filter((f) => all(knowledge(facts.filter((x) => x !== f))) !== now);
  // Different closest lines are worth a look, but they were never an answer.
  const change: Change = !after.lead && !before.lead ? "New lines to check" : after.lead?.sides ? "Now shows both" : after.lead && before.kind === "known gap" ? "Gap closed" : after.lead && !before.lead ? "New answer" : "Changed";
  return { question, before, after, k, because: each.length ? each : facts, change };
}

/** The four things that have to happen before a fact is in an answer, and how far this one got. */
export type StopId = "line" | "fact" | "decision" | "answer";
export interface Stop { id: StopId; state: "done" | "stopped" | "waiting" }
export interface Trail { /** The fact the question turns on. Without one, no document says it. */ proposal?: Proposal; decided?: Decided; stops: Stop[] }
/** Follows the fact this question turns on, whether or not it got in. Only a fact that would be the answer counts, so nothing is guessed. */
export function trail(s: State, question: string): Trail | null {
  const others = (p: Proposal) => inForce(s).filter((f) => f.proposal !== p);
  const p = s.proposals.find((x) => linesOf(x).length && replyTo(question, knowledge([...others(x), { proposal: x, decided: { outcome: x.against ? "replaced" : "approved", text: x.text, at: s.now, who: APPROVER.name } }])).lead?.id === x.id);
  const stops = (...states: Stop["state"][]): Stop[] => (["line", "fact", "decision", "answer"] as const).map((id, i) => ({ id, state: states[i]! }));
  if (!p) return replyTo(question, knowledge(inForce(s))).kind === "known gap" ? { stops: stops("stopped", "waiting", "waiting", "waiting") } : null;
  const d = s.decided[p.id];
  return { proposal: p, ...(d && { decided: d }), stops: !d ? stops("done", "done", "waiting", "waiting") : d.outcome === "rejected" ? stops("done", "done", "stopped", "stopped") : stops("done", "done", "done", "done") };
}

const HEDGES = ["usually", "often", "mostly", "most", "about", "almost", "sometimes", "may", "might"];
/** Words that soften the line and are missing from the fact. It advises and never blocks: whether it matters is for a person to say. */
export function dropped(text: string, lines: Line[]): string[] {
  const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]+/g) ?? []), fact = words(text), line = words(lines.map((l) => l.text).join(" "));
  return HEDGES.filter((h) => line.has(h) && !fact.has(h));
}

/** Everything that happened, for somebody to keep. */
export function historyRecord(s: State, questions: readonly string[]) {
  return {
    about: `The proposed facts were prepared for this demo, not extracted by AI. ${ROLES} So are the company, its documents and the times.`,
    history: s.history,
    facts: s.proposals.map((p) => ({ fact: p.id, proposed: p.text, proposedBy: PROPOSER.name, document: docOf(p).title, line: linesOf(p)[0]?.text ?? null, status: s.decided[p.id]?.outcome ?? "waiting", ...(s.decided[p.id] && { decidedBy: s.decided[p.id]!.who, says: s.decided[p.id]!.text }) })),
    answers: questions.map((q) => { const c = compare(s, q); return { question: q, change: c.change, before: c.before.spoken, after: c.after.spoken, because: c.because.map((f) => f.proposal.id) }; }),
  };
}
