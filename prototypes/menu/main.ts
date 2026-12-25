import "../experience/style.css";
import "./menu.css";
import { el } from "../../src/ui/dom";
import { show } from "../experience/drawing";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "../experience/flow";
import { CHOICES, choice, DID, GAP, LINKS, MAP, PARTS, type Pick } from "./content";

const state = { opened: new Set<string>(), link: "", pick: "" as Pick | "", part: "", stop: "" };
const picked = () => choice(state.pick);
/** Whether the page says what the person who runs it said. */
const holds = () => !!picked()?.holds;

/** Every screen ends with the real step behind it, so the example never has to stand on its own. */
const did = (text: string) => el("p", { class: "did" }, el("b", {}, "What I did: "), text);

/* ---------- 1. a page of links ---------- */
function openLink(id: string) {
  state.link = state.link === id ? "" : id;
  state.opened.add(id);
  flow.redraw();
  show(`#row-${id}`);
}
const drawLinks = (): Kid[] => [
  ...title("What does your team do?", "New leaders want to know. Your team's Confluence page is just a list of links."),
  el("div", { class: "old-page" }, el("h2", {}, "Useful links. Press one to see what's inside."),
    el("ul", {}, ...LINKS.map((l) => {
      const open = state.link === l.id;
      return el("li", { id: `row-${l.id}` }, el("button", { type: "button", id: `l-${l.id}`, class: "cl", "aria-expanded": String(open), onclick: () => openLink(l.id) }, l.name), open && el("p", { class: "inside" }, l.found));
    }))),
  did(DID.links),
];

/* ---------- 2. two people disagree ---------- */
function decide(id: Pick) {
  state.pick = id;
  flow.redraw();
  // The address keeps the choice, so a reload does too.
  try { history.replaceState(null, "", `#conflict/${id}`); } catch { /* some preview frames refuse address changes */ }
  show(".after");
  const c = picked()!;
  flow.say(`${c.headline} ${c.then}`);
}
const drawConflict = (): Kid[] => {
  const c = picked();
  return [
    ...title("What does the sales report cover?", "Which answer do you publish?"),
    el("div", { class: "asking" },
      el("div", { class: "tries", role: "group", "aria-label": "What to publish" }, ...CHOICES.map((x) => el("button", { type: "button", id: `c-${x.id}`, "aria-pressed": String(state.pick === x.id), onclick: () => decide(x.id) }, el("small", {}, x.from), " ", x.says))),
      c && el("div", { class: `after reply${c.holds ? " good" : " none"}` }, el("p", { class: "big" }, c.headline), el("p", {}, c.then))),
    did(DID.conflict),
  ];
};

/* ---------- 3. one page people can use ---------- */
function fix() {
  state.pick = "stores";
  state.part = "";
  flow.redraw();
  try { history.replaceState(null, "", "#page/stores"); } catch { /* as above */ }
  show("#part-not");
  document.getElementById("p-not")?.focus({ preventScroll: true });
  flow.say(`Fixed. ${picked()!.limit}`);
}
const drawPage = (): Kid[] => {
  const c = picked()!;
  return [
    ...title("Weekly sales report", "The new page answers the four things people ask."),
    el("ul", { class: "claims rows parts" }, ...PARTS.map((p) => {
      const not = p.id === "not", open = state.part === p.id;
      return el("li", { id: `part-${p.id}`, class: `${open ? "open" : ""}${not ? (c.holds ? " good" : " bad") : ""}` },
        el("button", { type: "button", id: `p-${p.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.part = open ? "" : p.id; flow.redraw(); show(`#part-${p.id}`); } }, el("small", {}, p.ask), el("span", { class: "said" }, not ? c.limit : p.says)),
        open && el("p", { class: "more" }, not ? (c.holds ? "The person who makes the report said so." : "The person who makes the report said it leaves out online sales.") : p.more),
        not && !c.holds && el("button", { type: "button", id: "fix", class: "fix", onclick: fix }, "Fix it: say online sales are left out"));
    })),
    did(DID.page),
  ];
};

/* ---------- 4. the menu ---------- */
const drawMap = (): Kid[] => {
  const s = MAP.find((x) => x.id === state.stop), limit = (id: string, not: string) => (id === "report" ? picked()!.limit : not);
  return [
    ...title("Now they can see what your team does.", "The links became answers. Press a question."),
    el("ol", { class: "map", "aria-label": "What the team can answer, in order" }, ...MAP.map((x) => el("li", {}, el("button", { type: "button", id: `m-${x.id}`, "aria-pressed": String(state.stop === x.id), onclick: () => { state.stop = x.id; flow.redraw(); show(".stop"); flow.say(`${x.name}. When not to use it: ${limit(x.id, x.not)} ${x.then}`); } }, el("strong", {}, x.ask), el("span", {}, x.name))))),
    s && el("div", { class: "stop reply" }, el("p", { class: "big" }, s.name), el("dl", {}, el("dt", {}, "When not to use it"), el("dd", {}, limit(s.id, s.not)), el("dt", {}, "What to do next"), el("dd", {}, s.then))),
    el("div", { class: "still" }, el("h2", {}, "Still missing"), el("p", {}, GAP), !holds() && el("p", {}, "The sales report page still says nothing about online sales.")),
    did(DID.map),
    s && onward(),
  ];
};

/* ---------- the path ---------- */
function restart() { Object.assign(state, { opened: new Set(), link: "", pick: "", part: "", stop: "" }); flow.go(0); }
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  about: "A demo by Jesse Liebman. It turns a page of links into a menu people can use.",
  note: "Based on a real Confluence rebuild. The pages shown are made up.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.pick ? 3 : state.opened.size ? 1 : 0),
  picked: () => state.pick,
  // A copied link brings its choice with it. Going back never undoes one that was changed since.
  restore: (id) => { if (!state.opened.size) state.opened.add(LINKS[0]!.id); if (!state.pick) state.pick = choice(id)?.id ?? ""; },
  side: [],
  steps: [
    { id: "links", label: "Links", draw: drawLinks, next: () => (state.opened.size ? { label: "Fix the sales report page" } : "Press a link.") },
    { id: "conflict", label: "Mistake", draw: drawConflict, next: () => (state.pick ? { label: "Publish the page" } : "Pick one.") },
    { id: "page", label: "New page", draw: drawPage, next: () => ({ label: "See the result" }) },
    { id: "map", label: "Result", draw: drawMap, next: () => (state.stop ? { again: restart, label: "Start over" } : "Press one.") },
  ],
});
flow.start();
