import "../experience/style.css";
import "./menu.css";
import { el } from "../../src/ui/dom";
import { show } from "../experience/drawing";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "../experience/flow";
import { CHOICES, choice, COMPANY, GAP, LINKS, MAP, PARTS, STORY, type Pick } from "./content";

const state = { opened: new Set<string>(), link: "", pick: "" as Pick | "", part: "", stop: "" };
const picked = () => choice(state.pick);
/** Whether the page says what the person who runs it said. */
const holds = () => !!picked()?.holds;

/* ---------- 1. a page of links ---------- */
function openLink(id: string) {
  state.link = state.link === id ? "" : id;
  state.opened.add(id);
  flow.redraw();
  show(`#row-${id}`);
}
const drawLinks = (): Kid[] => [
  ...title("What does your team do?", `New leaders at ${COMPANY} are asking. This is the page you have.`),
  el("div", { class: "old-page" }, el("h2", {}, "Planning team: useful links"),
    el("ul", {}, ...LINKS.map((l) => {
      const open = state.link === l.id;
      return el("li", { id: `row-${l.id}` }, el("button", { type: "button", id: `l-${l.id}`, class: "cl", "aria-expanded": String(open), onclick: () => openLink(l.id) }, l.name), open && el("p", { class: "inside" }, l.found));
    }))),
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
    ...title("Where does the crowd forecast work?", "The page and the person who runs it disagree. What do you publish?"),
    el("div", { class: "asking" },
      el("div", { class: "tries", role: "group", "aria-label": "What to publish" }, ...CHOICES.map((x) => el("button", { type: "button", id: `c-${x.id}`, "aria-pressed": String(state.pick === x.id), onclick: () => decide(x.id) }, el("small", {}, x.from), " ", x.says))),
      c && el("div", { class: `after reply${c.holds ? " good" : " none"}` }, el("p", { class: "big" }, c.headline), el("p", {}, c.then))),
  ];
};

/* ---------- 3. one page people can use ---------- */
function fix() {
  state.pick = "gates";
  state.part = "";
  flow.redraw();
  try { history.replaceState(null, "", "#page/gates"); } catch { /* as above */ }
  show("#part-not");
  document.getElementById("p-not")?.focus({ preventScroll: true });
  flow.say(`Fixed. ${picked()!.limit}`);
}
const drawPage = (): Kid[] => {
  const c = picked()!;
  return [
    ...title("Crowd forecast", "Four questions, one page."),
    el("ul", { class: "claims rows parts" }, ...PARTS.map((p) => {
      const not = p.id === "not", open = state.part === p.id;
      return el("li", { id: `part-${p.id}`, class: `${open ? "open" : ""}${not ? (c.holds ? " good" : " bad") : ""}` },
        el("button", { type: "button", id: `p-${p.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.part = open ? "" : p.id; flow.redraw(); show(`#part-${p.id}`); } }, el("small", {}, p.ask), el("span", { class: "said" }, not ? c.limit : p.says)),
        open && el("p", { class: "more" }, not ? (c.holds ? "The person who runs it said so: no gate, no count." : "The person who runs it said: only where there are ticket gates.") : p.more),
        not && !c.holds && el("button", { type: "button", id: "fix", class: "fix", onclick: fix }, "Use what the person who runs it said"));
    })),
  ];
};

/* ---------- 4. the menu ---------- */
const drawMap = (): Kid[] => {
  const s = MAP.find((x) => x.id === state.stop), limit = (id: string, not: string) => (id === "forecast" ? picked()!.limit : not);
  return [
    ...title("Now there's a menu.", `${LINKS.length} links became ${MAP.length} things your team can do. Press one.`),
    el("ol", { class: "map", "aria-label": "What the planning team can do, in order" }, ...MAP.map((x) => el("li", {}, el("button", { type: "button", id: `m-${x.id}`, "aria-pressed": String(state.stop === x.id), onclick: () => { state.stop = x.id; flow.redraw(); show(".stop"); flow.say(`${x.name}. Don't use it for: ${limit(x.id, x.not)} ${x.hands}`); } }, el("strong", {}, x.ask), el("span", {}, x.name))))),
    s && el("div", { class: "stop reply" }, el("p", { class: "big" }, s.name), el("dl", {}, el("dt", {}, "Don't use it for"), el("dd", {}, limit(s.id, s.not)), el("dt", {}, "What happens next"), el("dd", {}, s.hands))),
    el("div", { class: "still" }, el("h2", {}, "Still missing"), el("p", {}, GAP), !holds() && el("p", {}, "The crowd forecast page still doesn't say where it stops working.")),
    s && el("section", { class: "story", "aria-labelledby": "story-h" }, el("h2", { id: "story-h" }, "This one happened to me"), ...STORY.map((t) => el("p", {}, t)), el("p", { class: "aside" }, "The ferry company is made up. The problem isn't.")),
    s && el("p", { class: "behind" }, "Earlier versions: ", el("a", { id: "second", href: "second-version/" }, "ask a question and see who said it"), " or ", el("a", { id: "first", href: "first-version/" }, "write, check and approve a page"), "."),
    s && onward(),
  ];
};

/* ---------- the path ---------- */
function restart() { Object.assign(state, { opened: new Set(), link: "", pick: "", part: "", stop: "" }); flow.go(0); }
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  about: "A demo by Jesse Liebman. It turns a page of links into a menu people can use.",
  note: "The company, people and numbers are made up.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.pick ? 3 : state.opened.size ? 1 : 0),
  picked: () => state.pick,
  // A copied link brings its choice with it. Going back never undoes one that was changed since.
  restore: (id) => { if (!state.opened.size) state.opened.add(LINKS[0]!.id); if (!state.pick) state.pick = choice(id)?.id ?? ""; },
  side: [],
  steps: [
    { id: "links", label: "The links", draw: drawLinks, next: () => (state.opened.size ? { label: "Fix the first page" } : "Press a link.") },
    { id: "conflict", label: "The conflict", draw: drawConflict, next: () => (state.pick ? { label: "Publish the page" } : "Pick one.") },
    { id: "page", label: "The page", draw: drawPage, next: () => ({ label: "See the menu" }) },
    { id: "map", label: "The menu", draw: drawMap, next: () => (state.stop ? { again: restart, label: "Start over" } : "Press one.") },
  ],
});
flow.start();
