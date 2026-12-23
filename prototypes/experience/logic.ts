import { CAPABILITIES, CLAIMS, type Claim } from "./corpus";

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
