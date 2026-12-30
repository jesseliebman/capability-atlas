import { arrived, coupon, type Kept } from "./arrived";
import { reply, TRY } from "./ask";
import { ANSWER, ASKED, GAP, item, QUESTIONS, under, type Item } from "./content";

const doubt = (i: Item) => i.trust.split(". ")[0]!;
/** What an AI should do with one thing: use it, use it with the doubt said out loud, or stop. The trust label decides. */
export const useFor = (i: Item) => (doubt(i) === "High" ? "Use it. Say where it stops." : doubt(i) === "None yet" ? "Stop. Name who to ask instead." : "Use it, but say why it might be wrong and who to ask.");
export const RULES = [
  "If nothing on the menu covers the question, stop. Say so, and name who to ask.",
  "If two sources disagreed, say so. A person picks which one to believe.",
  "Never guess, and never make something sound surer than its trust label.",
];

/**
 * The same menu as data, for an AI to read. It is built from what the screens show, so the two can't disagree.
 * It carries the limits, the trust and what's missing too, because an AI that only gets the answers will sound sure of all of them.
 */
export function record(kept: Kept) {
  const c = coupon(kept), online = arrived(kept);
  const thing = (i: Item) => ({ name: i.name, tells_you: i.tells, status: i.status, trust: i.trust, limit: i.limit, ask: i.who, what_to_do: useFor(i), ...(i === c.item && { answers: { question: ASKED, answer: c.says, source: c.source, ...(c.note && { disagreement: c.note }) } }) });
  return {
    about: "A menu of what one team can help with. Made up for a demo.",
    rules_for_an_ai: RULES,
    menu: QUESTIONS.map((q) => ({ question: q.ask, things: [...under(q.id).map((i) => (i.id === ANSWER ? c.item : item(i.id)!)), ...(online?.question === q.id ? [online] : [])].map(thing) })),
    cannot_answer: TRY.map((q) => ({ question: q, r: reply(q, kept) })).filter(({ r }) => r.kind === "gap").map(({ question, r }) => ({ question, why: `${r.headline} ${r.detail}`, ask: r.item!.who })),
    still_missing: [GAP],
  };
}
export const asText = (kept: Kept) => JSON.stringify(record(kept), null, 1);
