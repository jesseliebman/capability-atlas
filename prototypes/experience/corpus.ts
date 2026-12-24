/**
 * One synthetic knowledge base for the page-testing team at a fictional mattress review site. Every person, number and quote is invented.
 * The page, the structured record, and the question box all read from this file. Nothing on the page is typed twice.
 */
export interface Line { id: string; text: string; supersededBy?: string }
export interface Source { id: string; title: string; kind: string; date: string; lines: Line[] }
export type Field = "answer" | "time" | "need" | "notFor" | "method" | "limit";
export interface Claim { id: string; cap: string; field: Field; text: string; cites: string[]; note?: string }
/** A line the page or the question box can say: a claim, the line that opens an answer, or what a word means. */
export interface Said { id: string; cap: string; text: string; cites: string[]; note?: string; /** What the quotes can't show by themselves. */ basis?: string }
export interface Capability { id: string; question: string; name: string }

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
  { id: "kept", question: "Did people keep the mattress?", name: "Kept-sale read" },
  { id: "next", question: "Which page should we fix next?", name: "Fix-next read" },
  { id: "number", question: "Which number is right?", name: "Number check" },
];

export const CLAIMS: Claim[] = [
  { id: "C01", cap: "test", field: "answer", text: "How many extra readers the new page sent to a store, compared with the old page over the same days.", cites: ["K4.4"] },
  { id: "C02", cap: "test", field: "time", text: "About two and a half weeks last time: three days to set up, two weeks to run, one day to read.", cites: ["K5.2"] },
  { id: "C03", cap: "test", field: "need", text: "A call before launch. Once everyone sees the new page, there is nobody left to compare with.", cites: ["K1.1", "K1.3"] },
  { id: "C04", cap: "test", field: "notFor", text: "A page that gets fewer than 500 clicks is too small to test. A test that small only catches very large effects.", cites: ["K1.2"], note: "A 2024 slide said 200. The interview is newer and explains why, so 500 replaced it." },
  { id: "C05", cap: "test", field: "method", text: "Flip a coin for every reader, agree what to count and when to stop, and do not stop early.", cites: ["K1.3", "K3.2"] },
  { id: "C06", cap: "test", field: "limit", text: "If someone edits the page while the test is running, the whole test can be lost.", cites: ["K5.3"] },

  { id: "C07", cap: "kept", field: "answer", text: "How many buyers kept what they bought, with a range around it.", cites: ["K4.2", "K7.2"] },
  { id: "C08", cap: "kept", field: "time", text: "About five working days.", cites: ["K6.2"] },
  { id: "C09", cap: "kept", field: "need", text: "How the readers you care about got to the page. The team only compares readers who came the same way.", cites: ["K7.1"] },
  { id: "C10", cap: "kept", field: "notFor", text: "Sales still inside the store's return window. People can still send those back.", cites: ["K1.4", "K4.2"] },
  { id: "C11", cap: "kept", field: "method", text: "Compare readers who came the same way, and leave out any sale that can still be returned.", cites: ["K7.1", "K4.2"] },
  { id: "C12", cap: "kept", field: "limit", text: "Fewer than 30 people is an anecdote, not a result.", cites: ["K7.2"] },

  { id: "C13", cap: "next", field: "answer", text: "What each page earns per visitor, set beside how many visitors it gets.", cites: ["K7.3", "K4.1"] },
  { id: "C14", cap: "next", field: "time", text: "About eight working days once we have the traffic and payouts.", cites: ["K6.3"] },
  { id: "C15", cap: "next", field: "need", text: "Traffic and payouts by page. Requests usually arrive without the traffic, and without both they stall.", cites: ["K6.1", "K6.3"] },
  { id: "C16", cap: "next", field: "notFor", text: "Picking the page whose store pays the most. If nobody finishes buying there, that money never shows up.", cites: ["K1.5"] },
  { id: "C17", cap: "next", field: "method", text: "Revenue per visitor and visitor count are always reported together.", cites: ["K7.3"] },
  { id: "C18", cap: "next", field: "limit", text: "It shows which pages earn more. It does not prove a new version would do better. That takes a page test.", cites: ["K4.1", "K1.1", "K1.3"] },

  { id: "C19", cap: "number", field: "answer", text: "What each version of the number counts, and why they differ.", cites: ["K2.2"] },
  { id: "C20", cap: "number", field: "time", text: "About two working days.", cites: ["K6.2"] },
  { id: "C21", cap: "number", field: "need", text: "Every version of the number you have seen, and where you saw it.", cites: ["K2.1"] },
  { id: "C22", cap: "number", field: "notFor", text: "Picking the number that looks best. Different counts can all be correct.", cites: ["K2.2"] },
  { id: "C23", cap: "number", field: "method", text: "Revenue per visitor is money from kept sales, divided by everyone who came to the page.", cites: ["K4.1"] },
  { id: "C24", cap: "number", field: "limit", text: "Each number has one owner, and changes to it are only reviewed once a month.", cites: ["K4.3"] },
];

/** The line that opens each answer page: what the documents say, or that they hold no result. */
export const ANSWERS: Said[] = [
  { id: "A1", cap: "test", text: "The new page sent 600 readers to a store, against 500 from the old one. That gap is more than luck would explain, but it doesn't prove the page did it.", cites: ["K5.1", "K5.4", "K4.5"], basis: "The part about luck is a sum on these counts: luck alone could explain a gap of about 61. Nobody wrote down how readers were split between the two pages, so the page can't be given the credit." },
  { id: "A2", cap: "kept", text: "No result is on file yet. The team can find out how many buyers kept what they bought, with a range around it.", cites: ["K4.2", "K7.2"], basis: `None of the ${SOURCES.length} documents gives a result. These lines say what the team counts.` },
  { id: "A3", cap: "next", text: "No result is on file yet. The team can find out what each page earns per visitor, beside how many visitors it gets.", cites: ["K4.1", "K7.3"], basis: `None of the ${SOURCES.length} documents gives a result. These lines say what the team counts.` },
  { id: "A4", cap: "number", text: "The pillow guide made $36,000 if you count the sales people kept, or $52,000 if you count every sale. Neither is wrong. They count different things.", cites: ["K2.1", "K2.2"] },
];
/** What a word means, as a sentence the question box can say. */
export const MEANINGS: Said[] = [
  { id: "M1", cap: "test", text: "Extra readers are how many the new page sent to a store, minus how many the old page sent over the same days.", cites: ["K4.4"] },
  { id: "M2", cap: "kept", text: "A kept sale is one that is past the store's return window. A sale still inside the window is left out, not counted as lost.", cites: ["K4.2"] },
  { id: "M3", cap: "test", text: "The range is where the real number most likely sits once you allow for luck. If zero is inside it, the gap could just be luck.", cites: ["K4.5"] },
];

/** What nobody has written down. Shown as missing, never filled in. */
export const GAPS: Record<string, string> = {
  test: "Nobody has written down what to do when a store changes its payout in the middle of a test.",
  kept: "Nobody has written down how long each store's return window is.",
  next: "Nobody has written down what it costs to rebuild a page.",
  number: "Nobody has written down who decides when two owners disagree.",
};

/** The lines that say what a word means, for each topic. Each one reads "Term: meaning". */
export const DEFINITIONS: Record<string, string[]> = { test: ["K4.4", "K4.5"], kept: ["K4.2"], next: ["K4.1"], number: ["K4.1", "K4.2"] };

/** What was counted in the comparison chart test. Nothing on the page can change these. */
export const COUNTED = { cap: "test", readersEach: 5000, newPage: 600, oldPage: 500, cites: ["K5.1", "K5.4"] } as const;
/** The one thing a visitor can suppose about those counts, and who gives a reason to wonder. */
export const WHAT_IF = {
  title: "Would that answer hold up?",
  question: "Some readers were going to a store anyway. What if the new page got more of them?",
  why: "It doesn't take many to change the answer. That's why the team flips a coin for every reader, so neither page gets more than its share.",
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
