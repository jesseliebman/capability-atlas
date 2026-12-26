import { arrived, coupon, type Kept } from "./arrived";
import { reply, TRY } from "./ask";
import { ANSWER, ASKED, GAP, item, QUESTIONS, under, type Item } from "./content";

/**
 * The same menu as data, for an AI to read. It is built from what the screens show, so the two can't disagree.
 * It carries the limits, the trust and what's missing too, because an AI that only gets the answers will sound sure of all of them.
 */
export function record(kept: Kept) {
  const c = coupon(kept), online = arrived(kept);
  const thing = (i: Item) => ({ name: i.name, tells_you: i.tells, status: i.status, trust: i.trust, limit: i.limit, ask: i.who, ...(i === c.item && { answers: { question: ASKED, answer: c.says, source: c.source, ...(c.note && { disagreement: c.note }) } }) });
  return {
    about: "A menu of what one team can help with. Made up for a demo.",
    menu: QUESTIONS.map((q) => ({ question: q.ask, things: [...under(q.id).map((i) => (i.id === ANSWER ? c.item : item(i.id)!)), ...(online?.question === q.id ? [online] : [])].map(thing) })),
    cannot_answer: TRY.map((q) => ({ question: q, r: reply(q, kept) })).filter(({ r }) => r.kind === "gap").map(({ question, r }) => ({ question, why: `${r.headline} ${r.detail}` })),
    still_missing: [GAP],
  };
}
export const asText = (kept: Kept) => JSON.stringify(record(kept), null, 1);
