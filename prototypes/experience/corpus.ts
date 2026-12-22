/**
 * One synthetic knowledge base for a fictional measurement team. Every person, number and quote is invented.
 * The page, the structured record, and the question box all read from this file. Nothing on the page is typed twice.
 */
export interface Line { id: string; text: string; supersededBy?: string }
export interface Source { id: string; title: string; kind: string; date: string; lines: Line[] }
export type Field = "answer" | "time" | "need" | "notFor" | "method" | "limit";
export interface Claim { id: string; cap: string; field: Field; text: string; cites: string[]; note?: string }
export interface Capability { id: string; question: string; name: string; aliases: string[] }

export const COMPANY = "Kettleworth";
export const FIELD_LABEL: Record<Field, string> = {
  answer: "What you get", time: "How long", need: "What we need from you", notFor: "When not to call us", method: "How we do it", limit: "Where it stops",
};

export const SOURCES: Source[] = [
  { id: "K1", title: "Exit interview with the retiring head of measurement", kind: "Interview transcript", date: "2026-09-14", lines: [
    { id: "K1.1", text: "People call us after the money is spent. By then all I can tell them is what happened, not whether they caused it." },
    { id: "K1.2", text: "Under 500 sign-ups I would not run it. You only catch the huge effects, and huge effects are rare." },
    { id: "K1.3", text: "Hold a random group back. Random. Not the clubs that forgot to put the posters up." },
    { id: "K1.4", text: "Ninety days. Before that you are measuring enthusiasm, not habit." },
    { id: "K1.5", text: "A channel can keep members beautifully and still lose you money on every one." },
  ] },
  { id: "K2", title: "Thread in the growth questions channel", kind: "Chat export", date: "2026-03-05", lines: [
    { id: "K2.1", text: "Marketing has active members at 41k, finance has 36k, the app team has 52k. Which one goes in the board deck?" },
    { id: "K2.2", text: "Finance counts people who paid. The app team counts anyone who opened the app. Nobody is wrong, they are counting different things." },
    { id: "K2.3", text: "Can someone just send me the right number by end of day?" },
  ] },
  { id: "K3", title: "Testing basics", kind: "Slide deck", date: "2024-02-20", lines: [
    { id: "K3.1", text: "A test needs at least 200 sign-ups.", supersededBy: "K1.2" },
    { id: "K3.2", text: "Agree the measure and the end date before launch. Do not stop early because it looks good." },
  ] },
  { id: "K4", title: "Metric definitions", kind: "Wiki page", date: "2026-08-02", lines: [
    { id: "K4.1", text: "Active member: checked in at a club or finished a class in the last 30 days." },
    { id: "K4.2", text: "Retained at day 90: active on day 90 after joining. Members who joined under 90 days ago are left out, not counted as lost." },
    { id: "K4.3", text: "Each metric has one owner. Changes are reviewed on the first Monday of the month." },
  ] },
  { id: "K5", title: "Spring trial offer, project review", kind: "Project review", date: "2026-06-18", lines: [
    { id: "K5.1", text: "The dashboard credited the offer with 600 sign-ups. The group that never saw it produced 500." },
    { id: "K5.2", text: "Setup took three days, the test ran two weeks, and the readout took one day." },
    { id: "K5.3", text: "We nearly lost the test because two clubs told everyone about the offer." },
  ] },
  { id: "K6", title: "Request log, first half of 2026", kind: "Ticket export", date: "2026-07-01", lines: [
    { id: "K6.1", text: "Most common request: where should next quarter's budget go. Usually sent without cost data attached." },
    { id: "K6.2", text: "Definition questions closed in two working days on average. Retention reads took five." },
    { id: "K6.3", text: "Channel reads took eight working days when spend was supplied, and stalled when it was not." },
  ] },
  { id: "K7", title: "Notes for new analysts", kind: "Onboarding notes", date: "2026-01-11", lines: [
    { id: "K7.1", text: "Compare members who joined in the same month. A January joiner and a June joiner are different people." },
    { id: "K7.2", text: "Report the range, not just the rate. Fewer than 30 people is an anecdote." },
    { id: "K7.3", text: "Put cost per member beside retention, always. Never one without the other." },
  ] },
];

export const CAPABILITIES: Capability[] = [
  { id: "holdout", question: "Did the promo bring in new members?", name: "Holdout test", aliases: ["promo", "promotion", "offer", "campaign", "discount", "cause", "work", "worked", "lift", "incremental", "test", "experiment", "effect", "holdout"] },
  { id: "retention", question: "Are new members staying?", name: "Retention read", aliases: ["stay", "staying", "stick", "keep", "quit", "leave", "churn", "retention", "habit", "cohort", "retained"] },
  { id: "channel", question: "Where should the next dollar go?", name: "Channel read", aliases: ["budget", "spend", "channel", "dollar", "money", "marketing", "invest", "payback", "acquisition", "cost"] },
  { id: "definition", question: "Which number is right?", name: "Metric check", aliases: ["number", "metric", "definition", "define", "dashboard", "disagree", "active", "report", "board", "count", "differ"] },
];

export const CLAIMS: Claim[] = [
  { id: "C01", cap: "holdout", field: "answer", text: "How many sign-ups the promo added, beyond the ones you would have had anyway.", cites: ["K5.1", "K1.1"] },
  { id: "C02", cap: "holdout", field: "time", text: "About two and a half weeks: three days to set up, two weeks to run, one day to read.", cites: ["K5.2"] },
  { id: "C03", cap: "holdout", field: "need", text: "A call before launch. After launch there is no untouched group left to compare with.", cites: ["K1.1", "K1.3"] },
  { id: "C04", cap: "holdout", field: "notFor", text: "Anything expecting fewer than 500 sign-ups. A test that small only catches very large effects.", cites: ["K1.2"], note: "A 2024 slide said 200. The interview is newer and explains why, so 500 replaced it." },
  { id: "C05", cap: "holdout", field: "method", text: "Hold back a random group, agree the measure and end date first, and do not stop early.", cites: ["K1.3", "K3.2"] },
  { id: "C06", cap: "holdout", field: "limit", text: "If the held-back group hears about the offer, the comparison is spoiled.", cites: ["K5.3"] },

  { id: "C07", cap: "retention", field: "answer", text: "The share of new members still active 90 days after joining, with a range around it.", cites: ["K4.2", "K7.2"] },
  { id: "C08", cap: "retention", field: "time", text: "About five working days.", cites: ["K6.2"] },
  { id: "C09", cap: "retention", field: "need", text: "The group you care about, and the decision that depends on it.", cites: ["K7.1"] },
  { id: "C10", cap: "retention", field: "notFor", text: "Members who joined less than 90 days ago. That measures enthusiasm, not habit.", cites: ["K1.4", "K4.2"] },
  { id: "C11", cap: "retention", field: "method", text: "Compare members who joined in the same month, and leave out anyone too new to measure.", cites: ["K7.1", "K4.2"] },
  { id: "C12", cap: "retention", field: "limit", text: "Groups under 30 people are shown but never ranked.", cites: ["K7.2"] },

  { id: "C13", cap: "channel", field: "answer", text: "What each channel costs per member, set beside how many of those members stay.", cites: ["K7.3", "K1.5"] },
  { id: "C14", cap: "channel", field: "time", text: "About eight working days once we have the spend.", cites: ["K6.3"] },
  { id: "C15", cap: "channel", field: "need", text: "Spend by channel. Most budget requests arrive without it, and they stall.", cites: ["K6.1", "K6.3"] },
  { id: "C16", cap: "channel", field: "notFor", text: "Choosing a channel on retention alone. One can keep members well and still lose money on each.", cites: ["K1.5"] },
  { id: "C17", cap: "channel", field: "method", text: "Cost per member and day 90 retention are always reported together.", cites: ["K7.3"] },
  { id: "C18", cap: "channel", field: "limit", text: "It describes the members each channel brought. It does not prove the channel made them stay.", cites: ["K1.1", "K7.1"] },

  { id: "C19", cap: "definition", field: "answer", text: "One number for your purpose, what it counts, and why the others differ.", cites: ["K2.2"] },
  { id: "C20", cap: "definition", field: "time", text: "About two working days.", cites: ["K6.2"] },
  { id: "C21", cap: "definition", field: "need", text: "Every version of the number you have seen, and where it will be used.", cites: ["K2.1"] },
  { id: "C22", cap: "definition", field: "notFor", text: "Picking the number that looks best. Different counts can all be correct.", cites: ["K2.2"] },
  { id: "C23", cap: "definition", field: "method", text: "An active member checked in at a club or finished a class in the last 30 days. Everything else gets its own name.", cites: ["K4.1", "K2.2"] },
  { id: "C24", cap: "definition", field: "limit", text: "Definitions change only at the monthly review, with the metric's owner in the room.", cites: ["K4.3"] },
];

/** The walkthrough. The scene draws the picture; the line is its transcript. */
export const SCENES = [
  { title: "Everyone lines up", text: "Take ten thousand people who could see the offer. Before launch, nobody has been treated differently." },
  { title: "Split them at random", text: "A coin flip puts five thousand in each lane. Same start line, same kind of people." },
  { title: "One lane gets the offer", text: "The top lane sees the promo. The bottom lane is held back and sees nothing new." },
  { title: "Count who joins", text: "Two weeks later, 600 people joined in the offer lane and 500 joined in the lane that never saw it." },
  { title: "Only the gap is yours", text: "The dashboard credits the promo with all 600. The test says 500 were coming anyway, so the promo earned about 100." },
] as const;

export const lineById = new Map(SOURCES.flatMap((s) => s.lines.map((l) => [l.id, { ...l, source: s }] as const)));
export const claimsFor = (cap: string) => CLAIMS.filter((c) => c.cap === cap);
export const claim = (cap: string, field: Field) => CLAIMS.find((c) => c.cap === cap && c.field === field)!;
