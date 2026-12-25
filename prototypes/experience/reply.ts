import { closest, type Near } from "./closest";
import type { Said } from "./corpus";
import { ask, BASE, missed, type Knowledge } from "./logic";

/** What the question box says back. The page, the spoken message and the saved record are all made from one of these, so they can't disagree. */
export type Kind = "answered" | "sources disagree" | "known gap" | "closest lines" | "no match";
export interface Reply {
  kind: Kind;
  headline: string;
  /** The sentences under the headline, in order. */
  detail: string[];
  spoken: string;
  /** Set only when the strict rules in logic.ts found an answer. */
  lead?: Said;
  near?: Near[];
  instead?: string;
  /** Words in the question that no document uses. */
  notFound: string[];
}
export const MAY_NOT = "These may not answer it.";
/** Offered when there is nothing to show. A test checks that it gets an answer. */
export const WORKS = "How small is too small for a test?";
const DISAGREED = "Two documents disagreed.";

export function replyTo(question: string, k: Knowledge = BASE): Reply {
  const a = ask(question, k);
  const reply = (r: Omit<Reply, "spoken" | "notFound">): Reply => ({ ...r, spoken: [r.headline, ...r.detail, ...(r.instead ? [r.instead] : [])].join(" "), notFound: a.ok ? [] : a.missing });
  if (a.ok && a.lead.sides) return reply({ kind: "sources disagree", headline: a.lead.text, detail: a.lead.sides, lead: a.lead });
  if (a.ok) return reply({ kind: a.lead.note ? "sources disagree" : "answered", headline: a.lead.text, detail: [...(a.lead.note ? [`${DISAGREED} ${a.lead.note}`] : []), ...(a.lead.basis ? [a.lead.basis] : [])], lead: a.lead });
  if (a.gap) return reply({ kind: "known gap", headline: missed(a), detail: [a.gap] });
  const near = closest(question, k.sources);
  if (near.length) return reply({ kind: "closest lines", headline: missed(a), detail: [MAY_NOT], near });
  return reply({ kind: "no match", headline: missed(a), detail: [...(a.missing.length ? [`No document says ${a.missing.map((m) => `"${m}"`).join(" or ")}.`] : []), "This one works:"], instead: WORKS });
}

const quoted = ({ line, source }: Near) => ({ title: source.title, date: source.date, quote: line.text });
/** The same reply, as data. `answer` is null unless there is one, and the closest lines are kept apart from `sources`. */
export function recordOf(question: string, r: Reply, k: Knowledge = BASE) {
  return {
    question,
    reply: r.kind,
    says: r.spoken,
    answer: r.lead ? r.lead.text : null,
    ...(r.lead && { sources: r.lead.cites.map((id) => { const l = k.lines.get(id)!; return quoted({ line: l, source: l.source }); }), ...(r.lead.note && { disagreement: r.lead.note }), ...(r.lead.sides && { disagreement: r.lead.sides.join(" ") }), ...(r.lead.basis && { basis: r.lead.basis }) }),
    ...(r.kind === "known gap" && { missing: r.detail[0]! }),
    ...(r.near && { closest: { note: MAY_NOT, lines: r.near.map((n) => ({ ...quoted(n), ...(n.replacedBy && { replacedBy: n.replacedBy.text }) })) } }),
    ...(!r.lead && { notFound: r.notFound }),
    ...(r.instead && { tryInstead: r.instead }),
  };
}
