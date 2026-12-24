import { answerFor, CAPABILITIES, claimsFor, COMPANY, COUNTED, DEFINITIONS, FIELD_LABEL, GAPS, lineById, SOURCES, WHAT_IF } from "./corpus";
import { howItWorks, LUCK, readIf } from "./logic";

/** Everything known about one topic, for software to read. Built from the same file as the page, so the two can't disagree. */
export function topicRecord(id: string) {
  const cap = CAPABILITIES.find((c) => c.id === id)!, claims = claimsFor(id), answer = answerFor(id), tested = id === COUNTED.cap;
  const cited = new Set([...answer.cites, ...claims.flatMap((c) => c.cites), ...DEFINITIONS[id]!, ...(tested ? [...COUNTED.cites, ...WHAT_IF.cites] : [])]);
  return {
    question: cap.question,
    topic: cap.name,
    company: `${COMPANY} (made up, and so are its numbers)`,
    answer: { id: answer.id, text: answer.text, sources: answer.cites, ...(answer.basis && { basis: answer.basis }) },
    facts: claims.map((c) => ({ id: c.id, label: FIELD_LABEL[c.field], text: c.text, sources: c.cites, ...(c.note && { disagreement: c.note }) })),
    definitions: DEFINITIONS[id]!.map((x) => { const [term, ...rest] = lineById.get(x)!.text.split(": "); return { term: term!, meaning: rest.join(": "), sources: [x] }; }),
    caveats: [claims.find((c) => c.field === "limit")!.text, ...(tested ? WHAT_IF.caveats : [])],
    missing: GAPS[id]!,
    ...(tested && {
      interactive: {
        title: WHAT_IF.title,
        describes: "Two bars show how many readers each page sent to a store. A slider marks off part of the new page's bar as extra readers who were going to a store anyway. The text under it says whether what's left is more than luck could explain.",
        counted: { readersEach: COUNTED.readersEach, newPage: COUNTED.newPage, oldPage: COUNTED.oldPage, sources: [...COUNTED.cites] },
        supposed: WHAT_IF.question,
        why: WHAT_IF.why,
        howItWorks: howItWorks(),
        sources: [...WHAT_IF.cites],
        readings: Array.from({ length: WHAT_IF.max / WHAT_IF.step + 1 }, (_, i) => { const r = readIf(i * WHAT_IF.step); return { moreWereGoingAnyway: r.supposed, gapLeft: r.left, luckCouldExplain: +LUCK.toFixed(1), range: [r.low, r.high], conclusion: `${r.headline} ${r.text}` }; }),
      },
    }),
    // A line that lost to a newer one stays in, marked, so nobody brings it back by mistake.
    sources: SOURCES.map((s) => ({ id: s.id, title: s.title, kind: s.kind, date: s.date, quotes: s.lines.filter((l) => cited.has(l.id) || (l.supersededBy && cited.has(l.supersededBy))).map((l) => ({ id: l.id, text: l.text, ...(l.supersededBy && { replacedBy: l.supersededBy }) })) })).filter((s) => s.quotes.length),
  };
}

/** The same record as a document. */
export function topicMarkdown(id: string): string {
  const r = topicRecord(id), from = (ids: string[]) => ` [${ids.join(", ")}]`;
  return [
    `# ${r.question}`, "", `${r.topic}. ${r.company}.`, "",
    "## The answer", "", `${r.answer.text}${from(r.answer.sources)}${r.answer.basis ? ` ${r.answer.basis}` : ""}`, "",
    "## What is known", "", ...r.facts.map((f) => `- **${f.label}:** ${f.text}${from(f.sources)}${f.disagreement ? ` Two sources disagreed. ${f.disagreement}` : ""}`), "",
    "## What the words mean", "", ...r.definitions.map((d) => `- **${d.term}:** ${d.meaning}${from(d.sources)}`), "",
    ...(r.interactive ? [
      `## ${r.interactive.title}`, "", r.interactive.describes, "",
      `Counted: each page was shown to ${r.interactive.counted.readersEach} readers. The new page sent ${r.interactive.counted.newPage} to a store and the old page sent ${r.interactive.counted.oldPage}.${from(r.interactive.counted.sources)}`, "",
      `Supposed: ${r.interactive.supposed}${from(r.interactive.sources)}`, "",
      "| If this many more were going anyway | Gap left | Luck could explain | Range | What it means |", "|---|---|---|---|---|",
      ...r.interactive.readings.map((x) => `| ${x.moreWereGoingAnyway} | ${x.gapLeft} | ${x.luckCouldExplain} | ${x.range[0]} to ${x.range[1]} | ${x.conclusion} |`), "", r.interactive.why, "",
      "### How the slider works it out", "", ...r.interactive.howItWorks.map((h) => `- **${h.label}:** ${h.text}`), "",
    ] : []),
    "## Keep in mind", "", ...r.caveats.map((c) => `- ${c}`), "",
    "## Still missing", "", r.missing, "",
    "## Sources", "", ...r.sources.flatMap((s) => [`### ${s.id}. ${s.title}`, "", `${s.kind}, ${s.date}`, "", ...s.quotes.map((q) => `- ${q.id}: "${q.text}"${q.replacedBy ? ` (replaced by ${q.replacedBy})` : ""}`), ""]),
  ].join("\n");
}
