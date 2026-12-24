import { SOURCES, type Line, type Source } from "./corpus";
import { FILLER, IDEA_OF } from "./wording";

/**
 * The lines nearest to a question, for when nothing answers it. They are only ever offered as "These may not answer it."
 * A score can't tell a question the documents cover from one they don't, so nothing here decides what counts as an answer.
 * It reads whatever documents it is given. Nothing is listed by hand, so a document added later is searched like the rest.
 */
export interface Near { line: Line; source: Source; /** The newer line, when this one lost to it. An old line is never shown without it. */ replacedBy?: Line }
export const MOST = 3;
/** How much of the question a line has to share. Below this, what they share is usually one passing word. */
const SHARE = 0.25;
/** A word in the document's title counts, but less than one in the line itself. */
const TITLE = 0.4;

/** Ideas that say what kind of question it is, not what it's about, and small words that turn up in any sentence. */
const ASKING = new Set("PAST WILL WOULD WHY WHO WHERE WHEN HOW WHICH IF NOT TELL TAKE GO".split(" "));
const SMALL = new Set("get gets got getting almost nearly already ever even very quite much many only again out up if else such into over".split(" "));
const stem = (w: string) => w.replace(/ies$/, "y").replace(/(?<=\w{3})(ing|ed|es|s|ly)$/, "").replace(/([^aeiou])\1$/, "$1").replace(/(?<=\w{3})e$/, "");
/** What some text is about: known words by their idea, others by their stem, and any length of time as one thing. */
function terms(text: string): Set<string> {
  const t = text.toLowerCase().replace(/[‘’]/g, "'").replace(/'\w+/g, "").replace(/(?<=\d),(?=\d)/g, ""), found = new Set<string>();
  if (/\bhow (long|fast|quick|quickly|soon)\b|\b(hour|day|week)s?\b/.test(t)) found.add("LENGTH");
  for (const w of t.replace(/\bhow (long|fast|quick|quickly|soon|many|much|often)\b/g, " ").match(/\d+|[a-z]+/g) ?? []) {
    if (FILLER.has(w) || SMALL.has(w) || w.length < 2) continue;
    const idea = IDEA_OF.get(w) ?? stem(w);
    if (!ASKING.has(idea)) found.add(idea);
  }
  return found;
}

/** Up to three lines, nearest first. Empty when no line shares enough with the question. */
export function closest(question: string, sources: Source[] = SOURCES): Near[] {
  const asked = [...terms(question)];
  const all = sources.flatMap((source) => { const title = terms(`${source.title} ${source.kind} ${source.date.slice(0, 4)}`); return source.lines.map((line) => ({ line, source, title, text: terms(line.text) })); });
  // A word few lines use says more than one they all use. A word no line uses says the most, and nothing can match it.
  const weight = new Map(asked.map((t) => [t, Math.log(1 + all.length / (1 + all.filter((l) => l.text.has(t) || l.title.has(t)).length))]));
  const whole = asked.reduce((sum, t) => sum + weight.get(t)!, 0);
  return all
    .map((l) => ({ ...l, share: asked.reduce((sum, t) => sum + weight.get(t)! * (l.text.has(t) ? 1 : l.title.has(t) ? TITLE : 0), 0) / whole }))
    .filter((l) => l.share >= SHARE)
    // Between two that share as much, the shorter one has less in it that wasn't asked about.
    .sort((a, b) => b.share - a.share || a.text.size - b.text.size)
    .slice(0, MOST).map(({ line, source }) => { const replacedBy = all.find((l) => l.line.id === line.supersededBy)?.line; return { line, source, ...(replacedBy && { replacedBy }) }; });
}
