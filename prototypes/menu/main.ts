import "../experience/style.css";
import "./menu.css";
import { el } from "../../src/ui/dom";
import { show } from "../experience/drawing";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "../experience/flow";
import { ANSWER, ASKED, DID, GAP, item, ITEMS, question, QUESTIONS, under, type Item, type QuestionId } from "./content";

const state = { opened: new Set<string>(), file: "", question: "" as QuestionId | "", part: "", found: "", presses: 0 };

/** Every screen ends with the real step behind it, so the example never has to stand on its own. */
const did = (text: string) => el("p", { class: "did" }, el("b", {}, "What I did: "), text);
const asked = (who: string) => el("p", { class: "asked" }, el("span", {}, who), " ", el("q", {}, ASKED));
const status = (i: Item) => el("em", { class: `status s-${i.status.split(" ").pop()}` }, i.status);

/* ---------- 1. the pile ---------- */
function openFile(id: string) {
  state.file = id;
  state.opened.add(id);
  flow.redraw();
  show(".inside");
  flow.say(`${id === ANSWER ? "Found it" : "Not this one"}. ${item(id)!.inside}`);
}
const drawFiles = (): Kid[] => {
  const i = item(state.file), hit = state.file === ANSWER;
  return [
    ...title("Your team has the answer. Somewhere.", ""),
    asked("A leader asks:"),
    el("ul", { class: "pile", "aria-label": "Your team's files" }, ...ITEMS.map((x) => el("li", {}, el("button", { type: "button", id: `f-${x.id}`, class: state.opened.has(x.id) ? "seen" : "", "aria-pressed": String(state.file === x.id), onclick: () => openFile(x.id) }, x.file)))),
    i && el("div", { class: `inside reply${hit ? " good" : " none"}` }, el("p", { class: "big" }, hit ? "Found it." : "Not this one."), el("p", {}, i.inside)),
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
  flow.say(`Two files help: ${under(id).map((i) => i.name).join(" and ")}.`);
}
const drawSort = (): Kid[] => [
  ...title("Start with what people ask.", "Pick a question. See which files help."),
  el("div", { class: "asking" },
    el("div", { class: "tries", role: "group", "aria-label": "The question" }, ...QUESTIONS.map((q) => el("button", { type: "button", id: `q-${q.id}`, "aria-pressed": String(state.question === q.id), onclick: () => sortBy(q.id) }, q.ask))),
    state.question && el("div", { class: "after reply" }, el("p", { class: "big" }, "These two help."), el("ul", { class: "sorted" }, ...under(state.question).map((i) => el("li", {}, el("s", {}, i.file), " ", el("strong", {}, i.name)))))),
  did(DID.sort),
];

/* ---------- 3. the page that answers it ---------- */
const drawPage = (): Kid[] => [
  ...title(question(state.question)!.ask, "This is your new page. Press one to see if you can rely on it."),
  el("ul", { class: "claims rows parts" }, ...under(state.question).map((i) => {
    const open = state.part === i.id;
    return el("li", { id: `part-${i.id}`, class: open ? "open" : "" },
      el("button", { type: "button", id: `p-${i.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.part = open ? "" : i.id; flow.redraw(); show(`#part-${i.id}`); } }, el("strong", {}, i.name), el("span", { class: "said" }, i.tells), status(i)),
      open && el("dl", { class: "more" }, ...([["Can I trust it?", i.trust], ["Where does it stop?", i.limit], ["Who do I ask?", `${i.who}.`]] as const).map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v)))));
  })),
  did(DID.page),
];

/* ---------- 4. the menu ---------- */
function find(id: string) {
  state.found = id;
  state.presses += 1;
  flow.redraw();
  show(".stop");
  flow.say(verdict().join(" "));
}
/** What pressing something on the menu tells you, measured against the hunt on the first screen. */
function verdict(): [string, string] {
  const i = item(state.found)!, tries = state.opened.size, took = state.presses === 1 ? "One press." : `${state.presses} presses.`;
  if (i.id !== ANSWER) return [`${i.name}: ${i.tells}`, i.question === item(ANSWER)!.question ? "Right question. This one isn't about the coupon." : "Not about the coupon. Try another question."];
  if (!state.opened.has(ANSWER)) return ["Found it.", `${took} You didn't find it in the pile.`];
  return ["Found it.", tries > 1 ? `${took} In the pile, you opened ${tries} files.` : "You got lucky in the pile. The next person won't need luck."];
}
const drawMenu = (): Kid[] => [
  ...title("Now anyone can find it.", ""),
  asked("Same leader, same question:"),
  el("div", { class: "menu" }, ...QUESTIONS.map((q) => el("section", {}, el("h2", {}, q.ask), el("ul", {}, ...under(q.id).map((i) => el("li", {}, el("button", { type: "button", id: `m-${i.id}`, "aria-pressed": String(state.found === i.id), onclick: () => find(i.id) }, el("strong", {}, i.name), i.status !== "In use" && status(i)))))))),
  state.found && el("div", { class: `stop reply${state.found === ANSWER ? " good" : " none"}` }, el("p", { class: "big" }, verdict()[0]), el("p", {}, verdict()[1])),
  el("p", { class: "still" }, el("b", {}, "Still missing: "), GAP),
  did(DID.menu),
  state.found === ANSWER && onward(),
];

/* ---------- the path ---------- */
function restart() { Object.assign(state, { opened: new Set(), file: "", question: "", part: "", found: "", presses: 0 }); flow.go(0); }
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  about: "A demo by Jesse Liebman. It turns a pile of files into a menu people can use.",
  note: "Based on a real Confluence rebuild. The files shown are made up.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.question ? 3 : state.opened.size ? 1 : 0),
  picked: () => state.question,
  // A copied link brings its question with it. Going back never undoes one that was changed since.
  restore: (id) => { if (!state.opened.size) state.opened.add(ITEMS[0]!.id); if (!state.question) state.question = question(id)?.id ?? ""; },
  side: [],
  steps: [
    { id: "files", label: "Pile", draw: drawFiles, next: () => (state.opened.size ? { label: "Sort the pile" } : "Open a file.") },
    { id: "sort", label: "Question", draw: drawSort, next: () => (state.question ? { label: "See the new page" } : "Pick one.") },
    { id: "page", label: "Answer", draw: drawPage, next: () => ({ label: "See the whole menu" }) },
    { id: "menu", label: "Menu", draw: drawMenu, next: () => (state.found === ANSWER ? { again: restart, label: "Start over" } : "Find the answer.") },
  ],
});
flow.start();
