import { ANSWERS, CLAIMS, COUNTED, GAPS, MEANINGS, NOT_YET, SOURCES, type Line, type Said, type Source } from "./corpus";
import { ANSWERED_BY, FILLER, IDEA_OF, MISSING_FOR, PHRASES, POLITE } from "./wording";

/* ---------- the what-if: how uneven could the two groups be before luck explains the rest? ---------- */
const { readersEach: EACH, newPage: NEW, oldPage: OLD } = COUNTED;
export const GAP = NEW - OLD;
/** How far luck moves the gap, as one standard error in store visits: the usual sum for the difference between two shares. */
const SPREAD = Math.sqrt((NEW / EACH * (1 - NEW / EACH) + OLD / EACH * (1 - OLD / EACH)) / EACH) * EACH;
/** The biggest gap luck alone would explain, 19 times out of 20. */
export const LUCK = 1.96 * SPREAD;
const luck = Math.round(LUCK);
export interface Reading { supposed: number; left: number; low: number; high: number; holds: boolean; headline: string; text: string }
/** What the same counts would mean if the new page got this many more of the readers who were going anyway. Says what the gap can support, not that the page caused it. */
export function readIf(supposed: number): Reading {
  const left = GAP - supposed, holds = left > LUCK;
  const base = { supposed, left, low: Math.round(left - LUCK), high: Math.round(left + LUCK), holds };
  if (supposed === 0) return { ...base, headline: "The gap is bigger than luck.", text: `The gap is ${GAP} store visits. Luck alone could explain about ${luck}.` };
  if (left <= 0) return { ...base, headline: "That explains the whole gap.", text: `Take away ${supposed} and nothing is left.` };
  return holds
    ? { ...base, headline: "Still bigger than luck.", text: `Take away ${supposed} and ${left} are left. Luck alone could explain about ${luck}.` }
    : { ...base, headline: "Now it could just be luck.", text: `Take away ${supposed} and ${left} are left. Luck alone could explain about ${luck}.` };
}
/** The sum behind the slider, for anybody who wants to check it. Every number comes from the counts. */
export function howItWorks(): { label: string; text: string }[] {
  const pct = (x: number) => `${+(x * 100).toFixed(1)}%`, a = NEW / EACH, b = OLD / EACH, each = EACH.toLocaleString("en-US"), tips = (z: number) => Math.round(GAP - z * SPREAD);
  return [
    { label: "What the slider changes", text: `One guess: how many more readers the new page got who were going to a store anyway. It never changes the ${NEW}, the ${OLD} or the ${each}.` },
    { label: "What was counted", text: `${NEW} of ${each} is ${pct(a)}. ${OLD} of ${each} is ${pct(b)}. That's ${GAP} more store visits.` },
    { label: "What luck could explain", text: `1.96 × √((${pct(a)} × ${pct(1 - a)} + ${pct(b)} × ${pct(1 - b)}) ÷ ${each}) × ${each} = ${LUCK.toFixed(1)}. If the two pages were really the same, luck would make a gap bigger than that about 1 time in 20.` },
    { label: "Where it tips", text: `${GAP} − ${LUCK.toFixed(1)} = ${(GAP - LUCK).toFixed(1)}. The slider moves in tens, so 30 leaves more than luck could explain and 40 doesn't.` },
    { label: "What that rests on", text: `1 in 20 is a habit, not a law. At a stricter 1 in 100 it would tip at about ${tips(2.576)}, and at a looser 1 in 10 at about ${tips(1.645)}. It also takes the guess as exact, and counts each reader once.` },
    { label: "What kind of check this is", text: `A what-if, not a new test. The ${LUCK.toFixed(1)} is worked out once from the counts and stays put while the slider moves. So it shows how sturdy the finding is if the groups weren't alike. It doesn't measure whether they were, or correct for it.` },
  ];
}

/* ---------- the question box: finds and quotes a line. It never writes one, and never picks the nearest. ---------- */
/** The two figures in the chat about the pillow guide. Any other amount of money is one nobody mentioned. */
const FIGURES = /^\$?(36|52)(,?000|k)$/;
/** What a question is about, as a set of ideas, and the words that couldn't be placed. `also` is words one approved fact reads its own way. */
export function ideasIn(question: string, also: Record<string, string> = {}): { ideas: Set<string>; unknown: string[] } {
  let t = question.toLowerCase().replace(/[‘’]/g, "'").replace(/\bcan't\b/g, "can not").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not").replace(/\b(what|who|how|when|where|it|that)'s\b/g, "$1 is").replace(/'ll\b/g, " will").replace(/'(s|d|re|ve|m)\b/g, "").replace(/s'(?=\s|$)/g, "s");
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  const ideas = new Set<string>(), unknown: string[] = [];
  let numerals = 0;
  for (const w of t.match(/\$?\d[\d,]*k?\b|[A-Za-z]+/g) ?? []) {
    if (FILLER.has(w)) continue;
    if (Object.hasOwn(also, w)) ideas.add(also[w]!);
    else if (FIGURES.test(w)) ideas.add("FIGURE");
    else if (/^\d/.test(w)) ideas.add(++numerals > 1 ? "NUMERALS" : "NUMERAL");
    else if (/^[A-Z]+$/.test(w)) ideas.add(w);
    else if (IDEA_OF.has(w)) ideas.add(IDEA_OF.get(w)!);
    else unknown.push(w);
  }
  return { ideas, unknown };
}
const has = (ideas: Set<string>, needs: string) => needs.split(" ").every((n) => n.split("|").some((x) => ideas.has(x)));
/** A line answers a question that has every idea in `needs` and none outside `needs` and `allows`. */
export interface Rule { id: string; needs: string; allows?: string; words?: Record<string, string> }
/** Everything the question box may read. The published one is BASE. authoring.ts makes others from approved facts, and never changes this one. */
export interface Knowledge { sources: Source[]; lines: Map<string, Line & { source: Source }>; said: Map<string, Said>; rules: Rule[]; gaps: Record<string, string>; words: Set<string> }
export const know = (sources: Source[], said: Said[], rules: Rule[], gaps: Record<string, string>): Knowledge => ({
  sources, rules, gaps,
  lines: new Map(sources.flatMap((source) => source.lines.map((l) => [l.id, { ...l, source }] as const))),
  said: new Map(said.map((l) => [l.id, l])),
  words: new Set(sources.flatMap((s) => [s.title, s.kind, ...s.lines.map((l) => l.text)].flatMap((t) => t.toLowerCase().match(/[a-z]+/g) ?? []))),
});
export const BASE = know(SOURCES, [...ANSWERS, ...NOT_YET, ...CLAIMS, ...MEANINGS], ANSWERED_BY.map(([id, needs, allows = ""]) => ({ id, needs, allows })), GAPS);

/** `gap` is the published gap the question lands on. `missing` is the words no document uses. */
/** What a miss may claim. Only a gap somebody checked can say nobody wrote it down. Any other miss may be on file in other words. */
export const missed = (a: { gap?: string }) => (a.gap ? "Nobody wrote that down." : "I couldn't find that.");
export type Answer = { ok: true; lead: Said } | { ok: false; gap?: string; missing: string[] };
/** The line that answers this question, or nothing. Every idea in the question has to be one the line covers. */
export function ask(question: string, k: Knowledge = BASE): Answer {
  const plain = ideasIn(question), { ideas, unknown } = plain;
  const fits = k.rules.filter(({ needs, allows = "", words }) => {
    const { ideas, unknown } = words ? ideasIn(question, words) : plain;
    if (unknown.length) return false;
    const covered = new Set([...POLITE, ...needs.split(/[ |]/), ...allows.split(" ")]);
    return has(ideas, needs) && [...ideas].every((i) => covered.has(i));
  }).map(({ id, needs }) => ({ id, size: needs.split(" ").length }));
  const most = Math.max(...fits.map((f) => f.size)), best = [...new Set(fits.filter((f) => f.size === most).map((f) => f.id))];
  // Two different lines that fit equally well is a guess, so it isn't an answer.
  if (best.length === 1) return { ok: true, lead: k.said.get(best[0]!)! };
  const gap = MISSING_FOR.find(([cap, needs, unless]) => k.gaps[cap] && has(ideas, needs) && !unless?.split(" ").some((i) => ideas.has(i)))?.[0];
  return { ok: false, ...(gap && { gap: k.gaps[gap]! }), missing: [...new Set(unknown.filter((w) => w.length > 1 && !k.words.has(w)))] };
}
