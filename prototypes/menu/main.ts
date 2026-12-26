import "../experience/style.css";
import "./menu.css";
import { el } from "../../src/ui/dom";
import { show } from "../experience/drawing";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "../experience/flow";
import { ANSWER, ANSWERED, ASKED, ASKED_UNDER, DID, EARLIER, GAP, item, ITEMS, NEXT, question, QUESTIONS, SOURCE, under, type Item, type QuestionId } from "./content";

/** `skipped` is a visit that starts past the pile, from a link or a reload. Nothing is known about that hunt, so nothing is said about it. */
const state = { opened: new Set<string>(), skipped: false, file: "", question: "" as QuestionId | "", part: "", found: "", presses: 0 };

/** Every screen ends with the thinking behind it, so the example never has to stand on its own. */
const did = (text: string) => el("p", { class: "did" }, el("b", {}, "What I did: "), text);
const asked = (who: string) => el("p", { class: "asked" }, el("span", {}, who), " ", el("q", {}, ASKED));
/** How far to trust it, where it stops and who to ask. The same three on the new page and on the menu. */
const facts = (i: Item) => [["Can I trust it?", i.trust], ["Where does it stop?", i.limit], ["Who do I ask?", `${i.who}.`]] as const;
const drawFacts = (i: Item) => el("dl", { class: "more" }, ...facts(i).map(([k, v]) => el("div", {}, el("dt", {}, k), " ", el("dd", {}, v))));
const status = (i: Item) => el("em", { class: `status s-${i.status.split(" ").pop()}` }, i.status);

/* ---------- 1. the pile ---------- */
function openFile(id: string) {
  state.file = id;
  state.opened.add(id);
  flow.redraw();
  show(".inside");
  flow.say(`${opened(id)} ${item(id)!.inside}`);
}
/** Says it is the right file, and leaves what it says for the menu. */
const opened = (id: string) => (id === ANSWER ? "This is the right file." : "Not this one.");
const drawFiles = (): Kid[] => {
  const i = item(state.file), hit = state.file === ANSWER;
  return [
    ...title("Your team has the answer. Somewhere.", ""),
    asked("A leader asks:"),
    el("ul", { class: "pile", "aria-label": "Your team's files" }, ...ITEMS.map((x) => el("li", {}, el("button", { type: "button", id: `f-${x.id}`, class: state.opened.has(x.id) ? "seen" : "", "aria-pressed": String(state.file === x.id), onclick: () => openFile(x.id) }, x.file)))),
    i && el("div", { class: `inside reply${hit ? " good" : " none"}` }, el("p", { class: "big" }, opened(i.id)), el("p", {}, i.inside)),
    did(DID.files),
  ];
};

/* ---------- 2. sort it by question ---------- */
function sortBy(id: QuestionId) {
  if (state.question !== id) state.part = "";
  state.question = id;
  flow.redraw();
  // The address keeps the choice, so a reload does too.
  try { history.replaceState(null, "", `#sort/${id}`); } catch { /* some preview frames refuse address changes */ }
  show(".after");
  flow.say(`${under(id).map((i) => i.name).join(" and ")}. ${helps().join(" ")}`);
}
/** Picking a question the leader didn't ask is allowed, and says so here and on the page it makes. */
const offTopic = () => state.question !== ASKED_UNDER;
/** Both files under the leader's kind of question are about it. Only one answers it, which is what the pile said too. */
const helps = () => (offTopic() ? ["These two help with that, not with the coupon."] : ["Both are about whether something made a difference.", `Only the ${item(ANSWER)!.name.toLowerCase()} answers this question.`]);
const drawSort = (): Kid[] => [
  ...title("Start with what people ask.", ""),
  asked("Same leader:"),
  el("p", { class: "sub" }, "Which kind of question is that?"),
  el("div", { class: "asking" },
    el("div", { class: "tries", role: "group", "aria-label": "The question" }, ...QUESTIONS.map((q) => el("button", { type: "button", id: `q-${q.id}`, "aria-pressed": String(state.question === q.id), onclick: () => sortBy(q.id) }, q.ask))),
    state.question && el("div", { class: "after reply" }, el("p", { class: "big" }, helps()[0]!), " ", helps()[1] && el("p", {}, helps()[1]!), el("ul", { class: "sorted" }, ...under(state.question).map((i) => el("li", {}, el("s", {}, i.file), " ", el("strong", {}, i.name)))))),
  did(DID.sort),
];

/* ---------- 3. the page that answers it ---------- */
const drawPage = (): Kid[] => [
  ...title(question(state.question)!.ask, "This is your new page. Press one to see if you can rely on it."),
  offTopic() && el("p", { class: "off" }, el("b", {}, "Neither covers the coupon."), " Go back to pick again."),
  el("ul", { class: "claims rows parts" }, ...under(state.question).map((i) => {
    const open = state.part === i.id;
    return el("li", { id: `part-${i.id}`, class: open ? "open" : "" },
      el("button", { type: "button", id: `p-${i.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.part = open ? "" : i.id; flow.redraw(); show(`#part-${i.id}`); } }, el("strong", {}, i.name), el("span", { class: "said" }, i.tells), status(i)),
      open && drawFacts(i));
  })),
  did(DID.page),
];

/* ---------- 4. the menu ---------- */
function find(id: string) {
  state.found = id;
  state.presses += 1;
  flow.redraw();
  show(".stop");
  const about = facts(item(id)!).flat();
  flow.say((id === ANSWER ? [ANSWERED, `The file says: “${SOURCE.line}”`, `${SOURCE.by}, ${SOURCE.date}.`, SOURCE.note, ...about, ...changed().map(([when, name, count]) => `${when}: ${name}. ${count}`)] : [...verdict(), ...about]).join(" "));
}
/** What the wrong thing on the menu tells you, and where to look instead. */
function verdict(): [string, string] {
  const i = item(state.found)!;
  return [`${i.name}: ${i.tells}`, i.question === item(ANSWER)!.question ? "Right question. This one isn't about the coupon." : "Not about the coupon. Try another question."];
}
/** The same answer on the first screen and on this one: what it was called, and what it took to find. Only what this visitor did. */
function changed(): [string, string, string][] {
  const i = item(ANSWER)!, tries = state.opened.size;
  const hunt = !tries ? `One of ${ITEMS.length} files.` : !state.opened.has(ANSWER) ? "You didn't find it." : tries > 1 ? `${tries} files opened.` : "You got lucky.";
  return [["Before", i.file, hunt], ["Now", i.name, `Under its question. ${state.presses === 1 ? "1 press" : `${state.presses} presses`}.`]];
}
const drawFound = (): Kid[] => [
  el("p", { class: "big" }, ANSWERED),
  el("figure", { class: "source" }, el("blockquote", {}, el("q", {}, SOURCE.line)), el("figcaption", {}, `${SOURCE.by}, ${SOURCE.date}. ${SOURCE.note}`)),
  drawFacts(item(ANSWER)!),
  el("dl", { class: "changed" }, ...changed().map(([when, name, count], n) => el("div", {}, el("dt", {}, `${when}:`), " ", el("dd", {}, el(n ? "strong" : "s", {}, name), " ", el("span", {}, count))))),
];
const drawMenu = (): Kid[] => [
  ...title("Now anyone can find it.", ""),
  asked("Same leader:"),
  el("div", { class: "menu" }, ...QUESTIONS.map((q) => el("section", {}, el("h2", {}, q.ask), el("ul", {}, ...under(q.id).map((i) => el("li", {}, el("button", { type: "button", id: `m-${i.id}`, "aria-pressed": String(state.found === i.id), onclick: () => find(i.id) }, el("strong", {}, i.name), i.status !== "In use" && status(i)))))))),
  state.found && el("div", { class: `stop reply${state.found === ANSWER ? " good" : " none"}` }, ...(state.found === ANSWER ? drawFound() : [el("p", { class: "big" }, verdict()[0]), el("p", {}, verdict()[1]), drawFacts(item(state.found)!)])),
  // The end, so it waits for the answer.
  state.found === ANSWER && el("details", { class: "to-do" }, el("summary", { id: "gap-s" }, "What's still missing"), el("p", { class: "still" }, GAP), el("p", { class: "still" }, el("b", {}, "What I'd do next: "), NEXT)),
  did(DID.menu),
  state.found === ANSWER && onward(false),
  // Two plain links, not cards, so they don't compete with the way on. They're always there, so Back and a reload find them.
  el("section", { class: "earlier", "aria-labelledby": "earlier-h" }, el("h2", { id: "earlier-h" }, EARLIER.title), el("p", {}, EARLIER.about),
    el("ul", {}, ...EARLIER.links.map((l) => el("li", {}, el("a", { id: l.id, href: l.href }, l.label))))),
];

/* ---------- the path ---------- */
function restart() { Object.assign(state, { opened: new Set(), skipped: false, file: "", question: "", part: "", found: "", presses: 0 }); flow.go(0); }
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  about: "A demo by Jesse Liebman. It turns a pile of files into a menu people can use.",
  note: "A problem I've seen. The files are made up.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.question ? 3 : state.opened.size || state.skipped ? 1 : 0),
  picked: () => state.question,
  // A copied link brings its question with it. Going back never undoes one that was changed since.
  restore: (id) => { if (!state.opened.size) state.skipped = true; if (!state.question) state.question = question(id)?.id ?? ""; },
  side: [],
  steps: [
    { id: "files", label: "Pile", draw: drawFiles, next: () => (state.opened.size || state.skipped ? { label: "Sort the pile" } : "Open a file.") },
    { id: "sort", label: "Question", draw: drawSort, next: () => (state.question ? { label: "See the new page" } : "Pick one.") },
    { id: "page", label: "Answer", draw: drawPage, next: () => ({ label: "See the whole menu" }) },
    { id: "menu", label: "Menu", draw: drawMenu, next: () => (state.found === ANSWER ? { again: restart, label: "Start over" } : "Find the answer.") },
  ],
});
flow.start();
