/**
 * One made-up team at a made-up ferry company. Every page, person and number is invented.
 * The shape of the story is the author's: a page of links, two people who disagree, one clear page, then a menu.
 */
export const COMPANY = "Marigold Ferries";

/** The old team page: what a link promises, and what is really behind it. */
export interface OldLink { id: string; name: string; found: string }
export const LINKS: OldLink[] = [
  { id: "forecast", name: "Crowd forecast (old)", found: "It says it works on every route. Nobody's name is on it." },
  { id: "alerts", name: "Delay alerts", found: "The page is empty." },
  { id: "signs", name: "Dock sign test, final", found: "38 slides. The answer is on slide 31." },
  { id: "study", name: "Spring crowd study", found: "A good result. It doesn't say how to ask for one." },
  { id: "contacts", name: "Who to contact", found: "Two of the three people have moved on." },
];

/** What somebody can publish about where the forecast works. Only one is what the person who runs it said. */
export type Pick = "every" | "gates" | "most";
export interface Choice { id: Pick; says: string; from: string; holds: boolean; headline: string; then: string; /** What the page then says under "When not to use it". */ limit: string }
export const CHOICES: Choice[] = [
  { id: "every", says: "It works on every route.", from: "The old page", holds: false, headline: "Somebody just got burned.", then: "A manager plans Saturday's crew for Harbor Island. It has no ticket gates, so the forecast was a guess.", limit: "Nothing listed." },
  { id: "gates", says: "It only works where there are ticket gates.", from: "The person who runs it", holds: true, headline: "This one holds up.", then: "It comes from the person who does the work, and it gives a reason: no gate, no count.", limit: "Routes without ticket gates." },
  { id: "most", says: "It works on most routes.", from: "Split the difference", holds: false, headline: "Now nobody can use it.", then: "Which routes? A manager has to call and ask, so the page didn't help.", limit: "Some routes. It doesn't say which." },
];
export const choice = (id: string) => CHOICES.find((c) => c.id === id);

/** The one good page. The limit isn't here, because the visitor decides what it says. */
export interface Part { id: string; ask: string; says: string; more: string }
export const PARTS: Part[] = [
  { id: "what", ask: "What does it do?", says: "Tells you how full each boat will be, a week ahead.", more: "Managers use it to decide how many crew to put on." },
  { id: "not", ask: "When shouldn't I use it?", says: "", more: "" },
  { id: "how", ask: "How does it work?", says: "It counts people at the ticket gates, then looks at the same week last year.", more: "The longer version has its own page, so this one stays short." },
  { id: "who", ask: "Who do I ask?", says: "The forecast lead, on the planning team.", more: "It names a job, not a person, so it still works after somebody moves on." },
];

/** What the team can do, in the order the work moves. Each one hands something to the next. */
export interface Stop { id: string; name: string; ask: string; not: string; hands: string }
export const MAP: Stop[] = [
  { id: "forecast", name: "Crowd forecast", ask: "How busy will it be?", not: "", hands: "Its busy days tell Delay alerts who to warn first." },
  { id: "alerts", name: "Delay alerts", ask: "Who needs to know?", not: "Changes with less than 10 minutes' notice.", hands: "Its messages are what Sign tests tries out." },
  { id: "signs", name: "Sign tests", ask: "Did people understand it?", not: "Docks with only a few riders a day.", hands: "What it learns goes back into the next alert." },
];

/** Never filled in. This is the part of the real story that is still open too. */
export const GAP = "Nobody has a plan for keeping this up to date.";
/** The author's own story, with nothing in it that hasn't happened. */
export const STORY = [
  "In my first week at a new job, I noted that my team had no menu of what it offered.",
  "Months later, a leader asked every area to tell its story. I already knew what was missing, so I rebuilt our pages.",
];
