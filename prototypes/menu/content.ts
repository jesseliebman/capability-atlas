/**
 * A team's Confluence page, before and after. The steps are the author's own. The example pages are made up, and are
 * things any office has, so nobody has to learn a business first.
 */

/** The old team page: what a link promises, and what is really behind it. */
export interface OldLink { id: string; name: string; found: string }
export const LINKS: OldLink[] = [
  { id: "report", name: "Weekly sales report", found: "It says it covers all sales. Nobody's name is on it." },
  { id: "survey", name: "Customer survey", found: "The page is empty." },
  { id: "dashboard", name: "Sales dashboard, final v2", found: "38 slides. The link is on slide 31." },
  { id: "contacts", name: "Who to contact", found: "Two of the three people have left." },
];

/** What somebody can publish about what the report covers. Only one is what the person who makes it said. */
export type Pick = "all" | "stores" | "most";
export interface Choice { id: Pick; says: string; from: string; holds: boolean; headline: string; then: string; /** What the page then says under "When not to use it". */ limit: string }
export const CHOICES: Choice[] = [
  { id: "all", says: "It covers all sales.", from: "The old page", holds: false, headline: "A leader just used the wrong number.", then: "They set next month's budget from it. Online sales were never in it.", limit: "Nothing listed." },
  { id: "stores", says: "It leaves out online sales.", from: "The person who makes the report", holds: true, headline: "Now people can trust it.", then: "It came from the person who does the work. If you need online sales, you know to look elsewhere.", limit: "When you need online sales. They aren't in it." },
  { id: "most", says: "It covers most sales.", from: "Split the difference", holds: false, headline: "Now everybody has to ask.", then: "Which sales are missing? The page doesn't say, so it didn't save anybody a question.", limit: "Some sales are missing. It doesn't say which." },
];
export const choice = (id: string) => CHOICES.find((c) => c.id === id);

/** The one good page. The limit isn't here, because the visitor decides what it says. */
export interface Part { id: string; ask: string; says: string; more: string }
export const PARTS: Part[] = [
  { id: "what", ask: "What is it?", says: "What each store sold last week.", more: "Leaders use it to see which stores need help." },
  { id: "not", ask: "When shouldn't I use it?", says: "", more: "" },
  { id: "how", ask: "How is it made?", says: "From the store registers, every Monday.", more: "The longer version has its own page, so this one stays short." },
  { id: "who", ask: "Who do I ask?", says: "The reporting lead.", more: "It names a job, not a person, so it still works after somebody leaves." },
];

/** What the team offers, by the question a leader would ask. */
export interface Stop { id: string; name: string; ask: string; not: string; then: string }
export const MAP: Stop[] = [
  { id: "report", name: "Weekly sales report", ask: "How much did we sell?", not: "", then: "If a number looks odd, open the dashboard." },
  { id: "dashboard", name: "Sales dashboard", ask: "What changed?", not: "When you need to know why. It only shows what.", then: "To find out why, look at the survey." },
  { id: "survey", name: "Customer survey", ask: "Why did it change?", not: "When only a few people answered.", then: "Use what customers said to decide what to fix." },
];

export const GAP = "Nobody has a plan for keeping this up to date.";

/** What the author did at each step, with nothing in it that hasn't happened. */
export const DID = {
  links: "In my first week at a new job, I noted that my team had no menu of what it offered.",
  conflict: "I checked our pages with the people who do the work, then fixed them.",
  page: "I added who to contact, and when not to act on a result.",
  map: "Months later, a leader asked every area to tell its story. So I rebuilt our Confluence.",
} as const;
