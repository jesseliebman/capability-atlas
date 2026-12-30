/**
 * What a team knows, before and after. The problem is one the author has seen. The files are made up, and are things any office
 * has, so nobody has to learn a business first. Nothing here comes from an employer.
 */

/** What somebody comes to ask. The new page is built around these. */
export type QuestionId = "working" | "difference" | "next";
export interface Question { id: QuestionId; ask: string }
export const QUESTIONS: Question[] = [
  { id: "working", ask: "What's working?" },
  { id: "difference", ask: "Did it make a difference?" },
  { id: "next", ask: "What should we do next?" },
];
export const question = (id: string) => QUESTIONS.find((q) => q.id === id);

/** How ready something is. */
export type Status = "In use" | "On trial" | "Just an idea";

/** One thing the team has: the name of the file it sits in, and what it is once somebody has sorted it out. */
export interface Item {
  id: string; file: string;
  /** What you learn by opening the file. */ inside: string;
  name: string; question: QuestionId; tells: string; status: Status;
  /** What backs the answer, and so how far to trust it. */ trust: string;
  limit: string; who: string;
}
export const ITEMS: Item[] = [
  { id: "report", file: "report_FINAL_v2.xlsx", inside: "Sales by store. Nothing about the coupon.", name: "Weekly sales report", question: "working", tells: "What each store sold last week.", status: "In use", trust: "High. It's a count.", limit: "Online sales aren't in it.", who: "The reporting lead" },
  { id: "survey", file: "Survey, 38 slides", inside: "Why customers say they bought. Nobody asked about the coupon.", name: "Customer survey", question: "difference", tells: "Why customers say they bought.", status: "In use", trust: "Some. Only some customers answered.", limit: "It's what people say, not what they did.", who: "The research lead" },
  { id: "forecast", file: "DRAFT don't share", inside: "A guess at next month's sales.", name: "Sales forecast", question: "next", tells: "What we'll probably sell next month.", status: "On trial", trust: "Not much yet. Nobody has checked it against real sales.", limit: "It's a range, not a promise.", who: "The planning lead" },
  { id: "test", file: "notes from March", inside: "It's from a test of the coupon. The menu will show what it says.", name: "Coupon test", question: "difference", tells: "Whether the coupon brought in sales.", status: "In use", trust: "High. Stores were picked at random, and the gap was bigger than luck usually makes.", limit: "It only covers that one coupon.", who: "The testing lead" },
  { id: "dashboard", file: "dashboard link (old?)", inside: "Sales went up in March. It doesn't say why.", name: "Sales dashboard", question: "working", tells: "What changed since yesterday.", status: "In use", trust: "Some. It's a count, but nobody has checked it's up to date.", limit: "It can't tell you why.", who: "The reporting lead" },
  { id: "planner", file: "idea for later", inside: "One line about planning the budget.", name: "Budget planner", question: "next", tells: "Where the next dollar should go.", status: "Just an idea", trust: "None yet. Nobody has built it.", limit: "You can't use it yet.", who: "The planning lead" },
];
export const item = (id: string) => ITEMS.find((i) => i.id === id);
export const under = (q: string) => ITEMS.filter((i) => i.question === q);

/** The one question a leader asks at the start, and again at the end. */
export const ASKED = "Did the coupon bring in sales?";
export const ANSWER = "test";
/** The question the leader's one falls under. */
export const ASKED_UNDER: QuestionId = "difference";
/** What the menu gives back at the end: the answer, and why to believe it. */
export const ANSWERED = "Yes. Randomly picked stores sold more with it.";

/** The line in the file that backs the answer, who wrote it and when. Made up, like the file, and the page says so beside it. */
export const SOURCE = { line: "We picked stores at random. The ones with the coupon outsold the rest.", by: "The testing lead", date: "March 27, 2026", note: "Made up for this demo." } as const;

export const GAP = "Nobody has a plan to keep this current.";
/** What the author would do about it. It hasn't been done, so the page puts "What I'd do next" in front of it. */
export const NEXT = "Give each item an owner and a check-by date, and mark it when the date passes.";

/** More to do with the same menu, one line each. All of it is optional, so it comes after it. The two links lead back to it, and the last one opens where it is. */
export const MORE = {
  title: "Do more with this menu",
  links: [
    { id: "ask", label: "Ask it your own question" },
    { id: "new-file", label: "See a new file fill a gap" },
  ],
  machine: { label: "See what an AI would read", about: "The same menu as data, with its limits and when to stop. No AI is connected.", save: "Save the file", file: "capability-atlas-menu.json" },
} as const;

/** The problem behind the demo, and what the author did about it here. A kind of problem, not the story of one job. */
export const DID = {
  files: "I built this around a problem I've seen: teams whose work nobody could find in one place.",
  sort: "People had questions. The team had a list of links. So I started with the questions.",
  page: "For each thing, I say how ready it is and what backs the answer.",
  menu: "I put everything in one place, under the questions people ask.",
  ask: "If nothing on the menu can help, it says so. It never guesses.",
  arrived: "When sources disagree, a person decides, and checks what's behind each.",
} as const;
