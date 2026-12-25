/**
 * One synthetic knowledge base for the page-testing team at a fictional mattress review site. Every person, number and quote is invented.
 * The page, the structured record, and the question box all read from this file. Nothing on the page is typed twice.
 */
export interface Line { id: string; text: string; supersededBy?: string }
export interface Source { id: string; title: string; kind: string; date: string; lines: Line[] }
export type Field = "answer" | "time" | "need" | "notFor" | "method" | "limit";
export interface Claim { id: string; cap: string; field: Field; text: string; cites: string[]; note?: string }
/** A line the page or the question box can say: a claim, the line that opens an answer, or what a word means. */
export interface Said { id: string; cap: string; text: string; cites: string[]; note?: string; /** What the quotes can't show by themselves. */ basis?: string; /** Set when two documents disagree and nobody has settled it: what each one says. */ sides?: string[] }
export interface Capability { id: string; question: string; name: string; /** Said beside the question before anybody presses it, when the documents hold no result. */ gap?: string }

export const COMPANY = "Pillow Fort";
export const FIELD_LABEL: Record<Field, string> = {
  answer: "What you get", time: "How long", need: "What we need from you", notFor: "When not to call us", method: "How we do it", limit: "Where it stops",
};

export const SOURCES: Source[] = [
  { id: "K1", title: "Goodbye interview with the head of page testing", kind: "Interview transcript", date: "2026-09-14", lines: [
    { id: "K1.1", text: "People call us after the new page is live for everybody. By then I can tell them what happened, not whether the page did it." },
    { id: "K1.2", text: "Under 500 clicks I would not run it. You only catch the huge effects, and huge effects are rare." },
    { id: "K1.3", text: "Flip a coin for every reader. A coin. Not old page last month, new page this month. Last month had a holiday sale in it." },
    { id: "K1.4", text: "A mattress sold is not a mattress kept. Wait for the return window to close before you celebrate." },
    { id: "K1.5", text: "A store can pay us beautifully for each sale and still earn us less, because nobody finishes buying there." },
  ] },
  { id: "K2", title: "Thread in the numbers questions channel", kind: "Chat export", date: "2026-03-05", lines: [
    { id: "K2.1", text: "The dashboard says the pillow guide made $52,000. Partnerships says $36,000. Which one do I tell the boss?" },
    { id: "K2.2", text: "The dashboard counts every sale. Partnerships counts the ones people kept. Nobody is wrong, they are counting different things." },
    { id: "K2.3", text: "Can someone just send me the right number by end of day?" },
  ] },
  { id: "K3", title: "Testing basics", kind: "Slide deck", date: "2024-02-20", lines: [
    { id: "K3.1", text: "A test needs at least 200 clicks.", supersededBy: "K1.2" },
    { id: "K3.2", text: "Agree what you are counting and when you will stop before launch. Do not stop early because it looks good." },
  ] },
  { id: "K4", title: "What our numbers mean", kind: "Wiki page", date: "2026-08-02", lines: [
    { id: "K4.1", text: "Revenue per visitor: money from kept sales, divided by everyone who came to the page." },
    { id: "K4.2", text: "Kept sale: past the store's return window. A sale still inside the window is left out, not counted as lost." },
    { id: "K4.3", text: "Each number has one owner. Changes are reviewed on the first Monday of the month." },
    { id: "K4.4", text: "Extra readers: how many the new page sent to a store, minus how many the old page sent over the same days." },
    { id: "K4.5", text: "Range: where the real number most likely sits once you allow for luck. If zero is inside it, the gap could just be luck." },
  ] },
  { id: "K5", title: "New comparison chart, project review", kind: "Project review", date: "2026-06-18", lines: [
    { id: "K5.1", text: "The page with the new chart sent 600 readers to a store. The old page, running at the same time, sent 500." },
    { id: "K5.2", text: "Setup took three days, the test ran two weeks, and the readout took one day." },
    { id: "K5.3", text: "We nearly lost the test because someone kept editing the new page while it was running." },
    { id: "K5.4", text: "Each page was shown to 5,000 readers." },
  ] },
  { id: "K6", title: "Request log, first half of 2026", kind: "Ticket export", date: "2026-07-01", lines: [
    { id: "K6.1", text: "Most common request: which page should we fix next. Usually sent without the traffic attached." },
    { id: "K6.2", text: "Questions about which number is right closed in two working days on average. Kept-sale reads took five." },
    { id: "K6.3", text: "Fix-next reads took eight working days when traffic and payouts were supplied, and stalled when they were not." },
  ] },
  { id: "K7", title: "Notes for new analysts", kind: "Onboarding notes", date: "2026-01-11", lines: [
    { id: "K7.1", text: "Compare readers who came the same way. Someone who searched for back pain and someone who tapped an ad are different people." },
    { id: "K7.2", text: "Report the range, not just the rate. Fewer than 30 people is an anecdote." },
    { id: "K7.3", text: "Put revenue per visitor beside the number of visitors, always. Never one without the other." },
  ] },
];

export const CAPABILITIES: Capability[] = [
  { id: "test", question: "Did the new page work?", name: "Page test" },
  { id: "next", question: "How do we pick a page to fix?", name: "Fix-next read" },
  { id: "number", question: "Which number is right?", name: "Number check" },
  { id: "kept", question: "Did people keep the mattress?", name: "Kept-sale read", gap: "A gap: no result on file yet" },
];

export const CLAIMS: Claim[] = [
  { id: "C01", cap: "test", field: "answer", text: "Extra store visits from the new page. Counted against the old, same days.", cites: ["K4.4"] },
  { id: "C02", cap: "test", field: "time", text: "About two and a half weeks last time. 3 days to set up, 2 weeks to run. One day to read.", cites: ["K5.2"] },
  { id: "C03", cap: "test", field: "need", text: "Call before launch. After that, nobody is left to compare.", cites: ["K1.1", "K1.3"] },
  { id: "C04", cap: "test", field: "notFor", text: "Under 500 clicks, don't test. You'd only catch very large effects.", cites: ["K1.2"], note: "A 2024 slide said 200. The interview is newer and says why." },
  { id: "C05", cap: "test", field: "method", text: "Flip a coin for every reader. Agree what to count, and when to stop. Don't stop early.", cites: ["K1.3", "K3.2"] },
  { id: "C06", cap: "test", field: "limit", text: "One edit mid-test can ruin it.", cites: ["K5.3"] },

  { id: "C07", cap: "kept", field: "answer", text: "How many buyers kept theirs. It comes with a range for luck.", cites: ["K4.2", "K7.2"] },
  { id: "C08", cap: "kept", field: "time", text: "About five working days.", cites: ["K6.2"] },
  { id: "C09", cap: "kept", field: "need", text: "How your readers got to the page. The team compares like with like.", cites: ["K7.1"] },
  { id: "C10", cap: "kept", field: "notFor", text: "Sales that can still be returned.", cites: ["K1.4", "K4.2"] },
  { id: "C11", cap: "kept", field: "method", text: "Compare readers who came the same way. Leave out sales that can be returned.", cites: ["K7.1", "K4.2"] },
  { id: "C12", cap: "kept", field: "limit", text: "Under 30 people is just an anecdote.", cites: ["K7.2"] },

  { id: "C13", cap: "next", field: "answer", text: "What each page earns per visitor. And how many visitors it gets.", cites: ["K7.3", "K4.1"] },
  { id: "C14", cap: "next", field: "time", text: "About eight working days. That's with traffic and payouts in hand.", cites: ["K6.3"] },
  { id: "C15", cap: "next", field: "need", text: "Traffic and payouts for each page. Without both, requests stall.", cites: ["K6.1", "K6.3"] },
  { id: "C16", cap: "next", field: "notFor", text: "Picking the store that pays the most. Buyers may not finish there.", cites: ["K1.5"] },
  { id: "C17", cap: "next", field: "method", text: "Revenue per visitor, with the count. Never one without the other.", cites: ["K7.3"] },
  { id: "C18", cap: "next", field: "limit", text: "It shows which pages earn more. It can't prove a new one would. That takes a page test.", cites: ["K4.1", "K1.1", "K1.3"] },

  { id: "C19", cap: "number", field: "answer", text: "What each number counts. Why they differ.", cites: ["K2.2"] },
  { id: "C20", cap: "number", field: "time", text: "About two working days.", cites: ["K6.2"] },
  { id: "C21", cap: "number", field: "need", text: "Every version you've seen. Where you saw each one.", cites: ["K2.1"] },
  { id: "C22", cap: "number", field: "notFor", text: "Picking the number that looks best. Different counts can all be right.", cites: ["K2.2"] },
  { id: "C23", cap: "number", field: "method", text: "Take the money from kept sales. Divide it by everyone who came. That's revenue per visitor.", cites: ["K4.1"] },
  { id: "C24", cap: "number", field: "limit", text: "Each number has one owner. Changes are reviewed once a month.", cites: ["K4.3"] },
];

/** The line that opens each answer page: what the documents say, or that they hold no result. */
export const ANSWERS: Said[] = [
  { id: "A1", cap: "test", text: "The new page got 600 store visits. The old one got 500. That's more than luck would explain. It doesn't prove the page did it.", cites: ["K5.1", "K5.4", "K4.5"], basis: "Luck alone could explain a gap of about 61. Nobody wrote down how readers were split, so the page can't get the credit." },
  { id: "A2", cap: "kept", text: "No result is on file yet. The team can find out.", cites: ["K4.2", "K7.2"], basis: `None of the ${SOURCES.length} documents has a result. These lines say what gets counted.` },
  { id: "A5", cap: "next", text: "Send the team traffic and payouts. With both, it took eight working days. Without them, requests stalled.", cites: ["K6.3", "K7.3"], basis: `The team puts what each page earns beside how many visitors it gets. None of the ${SOURCES.length} documents says which page to fix.` },
  { id: "A4", cap: "number", text: "The pillow guide has two numbers. $36,000 is the sales people kept. $52,000 is every sale. Neither is wrong.", cites: ["K2.1", "K2.2"] },
];
/** Asked often enough to have a line of its own, though no document holds the result. Only the question box says it. */
export const NOT_YET: Said[] = [
  { id: "A3", cap: "next", text: "No result is on file yet. The team can find out.", cites: ["K4.1", "K7.3"], basis: `None of the ${SOURCES.length} documents has a result. These lines say what gets counted.` },
];
/** What a word means, as a sentence the question box can say. */
export const MEANINGS: Said[] = [
  { id: "M1", cap: "test", text: "Extra readers are how many the new page sent to a store, minus how many the old page sent over the same days.", cites: ["K4.4"] },
  { id: "M2", cap: "kept", text: "A kept sale is one that is past the store's return window. A sale still inside the window is left out, not counted as lost.", cites: ["K4.2"] },
  { id: "M3", cap: "test", text: "The range is where the real number most likely sits once you allow for luck. If zero is inside it, the gap could just be luck.", cites: ["K4.5"] },
];

/** What nobody has written down. Shown as missing, never filled in. */
export const GAPS: Record<string, string> = {
  test: "Nobody wrote down a payout-change rule.",
  kept: "Nobody wrote down the return windows.",
  next: "Nobody wrote down what a rebuild costs.",
  number: "Nobody wrote down who settles a tie.",
};

/** The lines that say what a word means, for each topic. Each one reads "Term: meaning". */
export const DEFINITIONS: Record<string, string[]> = { test: ["K4.4", "K4.5"], kept: ["K4.2"], next: ["K4.1"], number: ["K4.1", "K4.2"] };

/** What was counted in the comparison chart test. Nothing on the page can change these. */
export const COUNTED = { cap: "test", readersEach: 5000, newPage: 600, oldPage: 500, cites: ["K5.1", "K5.4"] } as const;
/** The one thing a visitor can suppose about those counts, and who gives a reason to wonder. */
export const WHAT_IF = {
  title: "Would that answer hold up?",
  question: "How many extra were going anyway?",
  why: "A few can change the answer. So the team flips a coin.",
  /** What the numbers can't tell anybody. */
  caveats: [
    "These are visits to a store. They don't say anybody bought anything, or what the page earned.",
    "A gap that's bigger than luck only points to the page if a coin decided who saw which one.",
    "The counts are made up, and so is the what-if. Nothing on file says the two groups were uneven.",
  ],
  max: 100, step: 10, cites: ["K7.1", "K1.3"],
} as const;

export const lineById = new Map(SOURCES.flatMap((s) => s.lines.map((l) => [l.id, { ...l, source: s }] as const)));
export const claimsFor = (cap: string) => CLAIMS.filter((c) => c.cap === cap);
export const claim = (cap: string, field: Field) => CLAIMS.find((c) => c.cap === cap && c.field === field)!;
export const answerFor = (cap: string) => ANSWERS.find((a) => a.cap === cap)!;
