import { CAPABILITIES, CLAIMS, COUNTED, type Claim } from "./corpus";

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
  if (supposed === 0) return { ...base, headline: "The gap is bigger than luck.", text: `The new page had ${GAP} more store visits. Luck alone could explain about ${luck}, and ${GAP} is more than that.` };
  if (left <= 0) return { ...base, headline: "Who saw it explains the whole gap.", text: `Take those ${supposed} away and there's nothing left to put down to the page.` };
  return holds
    ? { ...base, headline: "Still bigger than luck.", text: `Take those ${supposed} away and ${left} are left. Luck alone could explain about ${luck}, and ${left} is more than that.` }
    : { ...base, headline: "Now it could just be luck.", text: `Take those ${supposed} away and ${left} are left. Luck alone could explain about ${luck}, so ${left} isn't enough to go on.` };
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

/* ---------- retrieval: finds and quotes claims. It never writes a sentence. ---------- */
const STOP = new Set("a an and any are as at be been but by can could did do does for from get give had has have how i if in into is it its just me much my of on or our out should so tell that the their them then there these they this to up us use was we were what when where which who whom whose why will with would you your long take takes need needs new next page pages reader readers visitor visitors people team pillow fort".split(" "));
export const stem = (w: string) => w.replace(/(ings?|ed|es|s|ly)$/, "").replace(/(.)\1$/, "$1");
const words = (t: string) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
export const terms = (t: string) => [...new Set(words(t).filter((w) => !STOP.has(w)).map(stem).filter((w) => w.length > 1))];

const DOCS = CLAIMS.map((c) => ({ claim: c, bag: new Set(words(c.text).map(stem)) }));
const df = (t: string) => DOCS.filter((d) => d.bag.has(t)).length;
/** The question's shape says which part of the record it wants. */
const WANTS: [RegExp, Claim["field"]][] = [
  [/how long|how many (days|weeks)|when will|turnaround|how (fast|quick|soon)/, "time"],
  [/need from|what do you need|bring|prepare|provide|send you/, "need"],
  [/when (not|shouldn)|not (call|use|suited)|too small|minimum|fewer|smallest|how small/, "notFor"],
  [/how do you|how does|method|calculate|define|definition|what counts|count as/, "method"],
  [/limit|wrong|risk|spoil|caveat|prove/, "limit"],
];

export type Answer = { ok: true; cap: (typeof CAPABILITIES)[number]; lead: Claim; more: Claim[] } | { ok: false; missing: string[] };
/** Best-matching capability, then its best-matching claims. Says so when the knowledge base has nothing. */
export function ask(question: string): Answer {
  const q = question.toLowerCase();
  const ts = terms(question);
  if (!ts.length) return { ok: false, missing: [] };
  const aliasOf = CAPABILITIES.map((c) => new Set(c.aliases.map(stem)));
  const known = ts.filter((t) => aliasOf.some((a) => a.has(t)) || df(t) > 0);
  const missing = ts.filter((t) => !known.includes(t)).map((t) => words(question).find((w) => stem(w) === t) ?? t);
  // More than half of the question must be something the knowledge base covers.
  if (!known.length || known.length <= ts.length / 2 || !ts.some((t) => aliasOf.some((a) => a.has(t)))) return { ok: false, missing };
  const capScore = CAPABILITIES.map((c, i) => ts.reduce((s, t) => s + (aliasOf[i]!.has(t) ? 3 : 0) + DOCS.filter((d) => d.claim.cap === c.id && d.bag.has(t)).length / (1 + df(t)), 0));
  const best = capScore.indexOf(Math.max(...capScore));
  const cap = CAPABILITIES[best]!;
  const want = WANTS.find(([re]) => re.test(q))?.[1] ?? "answer";
  const ranked = DOCS.filter((d) => d.claim.cap === cap.id)
    .map((d) => ({ c: d.claim, s: (d.claim.field === want ? 4 : 0) + ts.reduce((s, t) => s + (d.bag.has(t) ? 1 / df(t) : 0), 0) + (d.claim.field === "notFor" ? 0.2 : 0) }))
    .sort((a, b) => b.s - a.s || a.c.id.localeCompare(b.c.id));
  return { ok: true, cap, lead: ranked[0]!.c, more: ranked.slice(1, 3).map((r) => r.c) };
}
