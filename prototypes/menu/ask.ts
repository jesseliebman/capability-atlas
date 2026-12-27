import { arrived, coupon, fact, type Kept, type Verdict } from "./arrived";
import { ANSWER, item, type Item } from "./content";

/**
 * The question box. It points to the thing on the menu that can help, or says that nothing can. It never writes an answer.
 * There is one question it answers outright, the leader's, and only when every word in the question is one of that question's words.
 * No AI: a short list of words, read in order, so the same question always gets the same reply.
 */
export interface Reply { kind: "answer" | "look here" | "gap" | "no match"; headline: string; detail: string; /** What it points to, or the nearest thing when there is a gap. */ item?: Item }

/** The first is on the menu, the second was never tested, and the third is the gap the new file fills. */
export const TRY = ["Why do customers buy?", "Did the TV ad bring in sales?", "How much did we sell online?"] as const;
export const GAP_QUESTION = TRY[2];

const COUPON = /\b(coupons?|vouchers?)\b/, ONLINE = /\b(online|website|web ?site|web|e-?commerce)\b/;
const SALES = /\b(sales?|sell|sells|selling|sold|revenue|orders?)\b/, BUY = /\b(buy|buys|buying|bought|purchas\w+|shop here)\b/;
const WHY = /\b(why|because|reasons?|cause[ds]?)\b/, EFFECT = /\b(bring|brought|work(s|ed|ing)?|help(s|ed)?|make|made|difference|effect|lift(ed)?|raise[ds]?|increase[ds]?)\b/;
/** Things a team might try to sell more. The one test on the menu isn't about any of them. */
const TRIED = /\b(ads?|adverts?|tv|radio|campaigns?|emails?|homepage|prices?|pricing|loyalty|posters?|flyers?|promotions?|sponsorships?|new (web ?site|site|app))\b/;
const AHEAD = /\b(next|will|forecasts?|predict\w*|expect\w*|future|going to|tomorrow)\b/, MONEY = /\b(budgets?|spend\w*|dollars?|invest\w*)\b/;
const MOVED = /\b(yesterday|today|changed?|up|down|drop(ped)?|fell|rose|dashboards?|trends?)\b/;
const STORES = /\b(each|every|which|best|worst|top) stores?\b|\bstores? (did|sold|sell|sells)\b|\bby store\b/;
/** The leader's question in other words. Any word outside this list and it isn't that question. */
const LEADERS = new Set("did do does the a our that march coupon coupons voucher work bring in more sales sell us help helped make any difference raise increase lift".split(" "));
/** What the coupon file can speak to: whether it brought in sales, who ran the test and how far to trust it. Any other word and the reply doesn't offer it. */
const COVERED = new Set([...LEADERS, ..."is was were are has have can could should will would we i you me about what how who if whether there any this it its and or of for on to with not didn't doesn't don't really actually again next year month run ran running working worked works helping helps increased raised lifted boost boosted selling sold hurt lower drop fall go up down because change changed effect effective effectiveness impact affect result results happened when tell show say says know proof evidence prove test tested testing trust ask store stores".split(" ")]);
const ANOTHER = /\b(second|third|2nd|3rd|other|another|both|two|three|new|newer|next|last|latest|old|older|different|which|each|every) (coupons?|vouchers?)\b/;
const OPINION = /\b(customers?|people|shoppers?|buyers?|anyone|anybody|they)\b.*\b(say|says|said|think|thought|like|liked|love|loved|hate|hated|feel|felt|want|wanted)\b|\b(surveys?|feedback|opinions?|complain\w*|reviews?)\b/;
const PROFIT = /\b(profit\w*|margins?|roi)\b/, COST = /\b(costs?|money|worth|paid|pay|pays)\b/;

const pointTo = (i: Item): Reply => ({ kind: "look here", headline: `The ${i.name.toLowerCase()} can help.`, detail: `It shows: ${i.tells[0]!.toLowerCase()}${i.tells.slice(1)}`, item: i });
const points = (id: string) => pointTo(item(id)!);
const gap = (headline: string, detail: string, near: string): Reply => ({ kind: "gap", headline, detail, item: item(near)! });

/** A question about the coupon that isn't the leader's. The file is offered only when it covers what was asked. */
function aboutCoupon(q: string, words: string[], c: Verdict): Reply {
  const name = `The ${c.item.name.toLowerCase()}`, only = `${name} only shows whether the coupon brought in sales.`;
  if (OPINION.test(q)) return gap("Nothing here covers that.", "The customer survey didn't ask about the coupon.", "survey");
  if (ANOTHER.test(q)) return gap("Nobody has tested that.", `${name} only covers one coupon.`, ANSWER);
  if (PROFIT.test(q) || COST.test(q)) return gap("Nothing here covers that.", only, ANSWER);
  if (/\bwhy\b/.test(q)) return gap("Nothing here can tell you why.", only, ANSWER);
  // The new file is about online orders, so it covers those once it has replaced the test.
  if (words.every((w) => COVERED.has(w) || (c.swapped && ONLINE.test(w)))) return pointTo(c.item);
  return { kind: "no match", headline: "I couldn't find that.", detail: only };
}

/** `kept` is what was decided about the new file. What it says only counts once it is on the menu. */
export function reply(question: string, kept: Kept = {}): Reply {
  const online = arrived(kept), c = coupon(kept);
  const q = question.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' -]/g, " "), has = (...all: RegExp[]) => all.every((r) => r.test(q));
  const words = q.split(/\s+/).filter(Boolean);
  if (has(COUPON) && /^(did|do|does)$/.test(words[0]!) && (has(SALES) || has(EFFECT)) && words.every((w) => LEADERS.has(w))) return { kind: "answer", headline: c.says, detail: c.note, item: c.item };
  if (has(COUPON)) return aboutCoupon(q, words, c);
  if (has(PROFIT)) return gap("Nothing here covers that.", "The weekly sales report is the closest. It shows sales, not profit.", "report");
  if (/\bsurveys?\b/.test(q) || has(WHY, BUY) || /\bwhat (do|did) (our )?customers (say|think|want)\b(?! (about|of)\b)/.test(q)) return points("survey");
  if (has(MONEY)) return gap("Nothing here can help with that yet.", "The budget planner is just an idea. Nobody has built it.", "planner");
  if (has(TRIED) && (has(EFFECT) || (/^(did|do|does)$/.test(words[0]!) && has(SALES)))) return gap("Nobody has tested that.", c.swapped ? "There's no test on the menu." : "The only test on the menu is about the coupon.", ANSWER);
  if (has(WHY, SALES)) return gap("Nothing here can tell you why.", "The sales dashboard only shows that sales changed.", "dashboard");
  if (has(ONLINE) && (has(SALES) || has(BUY))) return has(AHEAD) ? gap("Nothing here covers that.", "The sales forecast doesn't say anything about online sales.", "forecast")
    : online ? { kind: "look here", headline: fact("count").line, detail: "", item: online }
    : gap("Nothing here covers that.", "The weekly sales report is the closest. Online sales aren't in it.", "report");
  if (has(AHEAD, SALES) || /\bforecasts?\b/.test(q)) return points("forecast");
  if (has(MOVED, SALES) || /\bdashboards?\b/.test(q)) return points("dashboard");
  if (has(SALES) || has(STORES)) return points("report");
  return { kind: "no match", headline: "I couldn't find that.", detail: "Nothing on the menu is about it, as far as this simple search can tell." };
}
