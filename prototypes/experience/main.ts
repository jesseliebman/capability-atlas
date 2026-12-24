import "./style.css";
import { el } from "../../src/ui/dom";
import { answerFor, CAPABILITIES, claimsFor, COUNTED, FIELD_LABEL, GAPS, lineById, SOURCES, WHAT_IF, type Field, type Said } from "./corpus";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "./flow";
import type { Near } from "./closest";
import { howItWorks, readIf } from "./logic";
import { MAY_NOT, recordOf, replyTo, type Reply } from "./reply";
import { topicMarkdown, topicRecord } from "./topic";

const state = { cap: "", claim: "", asked: "", supposed: 0, team: false };
const cap = () => CAPABILITIES.find((c) => c.id === state.cap) ?? CAPABILITIES[0]!;

/** Whatever a press changes has to be on the screen. */
const show = (selector: string) => {
  const e = document.querySelector(selector);
  // Something too tall to fit starts at the top, so its beginning is never the part that's cut off.
  e?.scrollIntoView({ block: e.getBoundingClientRect().height > innerHeight - 134 ? "start" : "nearest", behavior: "instant" });
};

/** One short sentence to a line, so nothing has to be read as a block. */
const lines = (text: string) => text.split(/(?<=[.?]) (?=[A-Z$\d])/).flatMap((t, i) => [i ? " " : null, el("span", { class: "line" }, t)]);

/* ---------- 1. pick a question ---------- */
function choose(id: string) {
  // The answer starts open to show that sentences do open. Where there is a slider, that comes first instead.
  Object.assign(state, { cap: id, claim: id === COUNTED.cap ? "" : answerFor(id).id, asked: "", supposed: 0, team: false });
  box.value = "";
}
function pick(id: string) { choose(id); flow.go(1); }
const drawPick = (): Kid[] => [
  ...title("What do you want to know?", "You're rebuilding a mattress review page."),
  el("p", { class: "aside" }, `The answers are scattered over ${SOURCES.length} documents.`),
  el("div", { class: "lanes", role: "group", "aria-label": "Pick a question" }, ...CAPABILITIES.map((c) => el("button", { type: "button", class: "lane", id: `q-${c.id}`, "aria-pressed": String(state.cap === c.id), onclick: () => pick(c.id) }, el("span", {}, el("span", { class: "line" }, c.question), ...(c.gap ? [" ", el("small", { class: "line gap" }, c.gap)] : [])), el("span", { class: "arrow", "aria-hidden": "true" }, "→")))),
];

/* ---------- 2. the answer, and who said it ---------- */
/** What somebody needs once they want to call the team. It stays folded away from the answer. */
const TEAM: Field[] = ["answer", "time", "need", "notFor"];
/** The documents a set of quoted lines came from. */
const sourcesOf = (cites: readonly string[]) => SOURCES.filter((s) => cites.some((id) => lineById.get(id)!.source.id === s.id));
const quoteLines = (c: Said) => el("ul", { class: "lines" }, ...c.cites.map((id) => {
  const l = lineById.get(id)!;
  return el("li", {}, el("q", {}, l.text), el("small", {}, `${l.source.title}, ${l.source.date.slice(0, 4)}`));
}), c.note ? el("li", { class: "conflict" }, "Two documents disagreed. ", c.note) : null, c.basis ? el("li", { class: "conflict" }, c.basis) : null);

const names = (ids: readonly string[]) => sourcesOf(ids).map((s) => s.title).join("; ");
/** What was counted stays put. The slider only changes what you suppose about it, and what that would mean. */
function drawWhatIf(): HTMLElement {
  const bar = (name: string, n: number, cut?: HTMLElement) => el("div", { class: `count-row${n === COUNTED.newPage ? "" : " old"}` }, el("p", {}, el("span", {}, name), " ", el("b", {}, String(n))), el("div", { class: "count-bar", "aria-hidden": "true", style: `width:${(n / COUNTED.newPage) * 100}%` }, cut));
  const cut = el("div", { class: "cut" }), out = el("output", { for: "whatif" }), result = el("div", { class: "result", role: "status" });
  const input = el("input", { id: "whatif", type: "range", min: 0, max: WHAT_IF.max, step: WHAT_IF.step, value: String(state.supposed), oninput: () => { state.supposed = Number(input.value); update(); },
    // Reaching the slider by keyboard has to bring its result with it. Not every browser scrolls that far by itself.
    onkeyup: () => show(".result") });
  function update() {
    const r = readIf(state.supposed), said = `${r.supposed} more`;
    cut.style.width = `${(r.supposed / COUNTED.newPage) * 100}%`;
    out.textContent = said;
    input.setAttribute("aria-valuetext", said);
    result.classList.toggle("lost", !r.holds);
    result.replaceChildren(el("p", { class: "big" }, r.headline), el("p", {}, ...lines(r.text)));
  }
  update();
  return el("section", { class: "whatif", "aria-labelledby": "whatif-h" },
    el("h2", { id: "whatif-h" }, WHAT_IF.title),
    el("div", { class: "counted" }, bar("New page", COUNTED.newPage, cut), bar("Old page", COUNTED.oldPage), el("p", { class: "aside" }, "Store visits, not sales.")),
    el("div", { class: "supposed" }, el("label", { for: "whatif" }, WHAT_IF.question), el("p", { class: "aside" }, "Drag to find out."), out, input),
    result);
}

const download = (name: string, type: string, text: string) => { const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); URL.revokeObjectURL(a.href); flow.say(`Saved ${name} to your downloads.`); };
/** The whole topic, including what the page leaves out to stay short. */
function drawKnowledge(): HTMLElement {
  const id = cap().id, json = JSON.stringify(topicRecord(id), null, 1), name = `pillow-fort-${id}`;
  return el("details", { class: "knowledge", open: !!document.querySelector<HTMLDetailsElement>(".knowledge")?.open }, el("summary", { id: "knowledge" }, "See what an AI would be given"),
    el("p", {}, "This is data an AI could read. No AI is connected here."),
    id === COUNTED.cap && el("div", { class: "sum" }, el("h2", {}, "How the slider works it out"), el("dl", {}, ...howItWorks().flatMap((h) => [el("dt", {}, h.label), el("dd", {}, h.text)]), el("dt", {}, "Who was counted"), el("dd", {}, `${COUNTED.readersEach.toLocaleString("en-US")} readers saw each page.`), el("dt", {}, "Why it matters"), el("dd", {}, WHAT_IF.why), el("dt", {}, "What it can't tell you"), el("dd", {}, WHAT_IF.caveats.join(" ")), el("dt", {}, "Where it comes from"), el("dd", {}, `The counts: ${names(COUNTED.cites)}. The reason to wonder: ${names(WHAT_IF.cites)}.`))),
    el("div", { class: "saves" }, el("button", { type: "button", id: "save-json", onclick: () => download(`${name}.json`, "application/json", json) }, "Download JSON"), el("button", { type: "button", id: "save-md", onclick: () => download(`${name}.md`, "text/markdown", topicMarkdown(id)) }, "Download Markdown")),
    el("pre", { id: "topic", tabindex: "0", "aria-label": "Everything about this question, as JSON" }, json));
}

/** The sentence whose sources disagreed, where there is one, comes first and starts open, so the disagreement is never a third press away. */
function drawTeam(team: Said[], list: (some: Said[]) => HTMLElement): HTMLElement {
  const box = el("details", { class: "team", open: state.team }, el("summary", { id: "team" }, "Working with this team"), list([...team].sort((a, b) => Number(!!b.note) - Number(!!a.note))));
  box.querySelector("summary")!.addEventListener("click", (e) => {
    e.preventDefault();
    state.team = !state.team;
    if (state.team) state.claim = team.find((c) => c.note)?.id ?? state.claim;
    flow.redraw();
    show(state.team ? ".team" : "#team");
  });
  return box;
}

const drawAnswer = (): Kid[] => {
  const id = cap().id, answer = answerFor(id), facts = claimsFor(id), tested = id === COUNTED.cap;
  const team = facts.filter((c) => TEAM.includes(c.field)), limits = facts.filter((c) => c.field === "limit");
  const cites = [...[answer, ...team, ...limits].flatMap((c) => c.cites), ...(tested ? [...COUNTED.cites, ...WHAT_IF.cites] : [])];
  const list = (some: (Said & { field?: Field })[], kind = "") => el("ul", { class: `claims ${kind}` }, ...some.map((c) => {
    const open = c.id === state.claim;
    return el("li", { class: open ? "open" : "" },
      el("button", { type: "button", id: `cl-${c.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.claim = open ? "" : c.id; flow.redraw(); show(".claims .open"); } }, c.field ? el("small", {}, FIELD_LABEL[c.field]) : null, ...lines(c.text)),
      open && quoteLines(c));
  }));
  return [
    ...title(cap().question, `From ${sourcesOf(cites).length} documents. Press + to see who said it.`),
    el("div", { class: `found${tested ? " tested" : ""}` },
      list([answer], "answer"),
      tested && drawWhatIf(),
      el("div", { class: "limits" }, list(limits), el("div", { class: "missing" }, el("h2", {}, "Still missing"), el("p", {}, GAPS[id]!)))),
    drawKnowledge(),
    drawTeam(team, list),
    !tested && el("div", { class: "pointer" }, el("p", {}, "This one has counts you can test:"), el("button", { type: "button", id: "to-counts", class: "link", onclick: () => pick(COUNTED.cap) }, CAPABILITIES.find((c) => c.id === COUNTED.cap)!.question)),
  ];
};

/* ---------- 3. ask your own ---------- */
const TRY = ["How small is too small for a test?", "Which revenue number is right?", "When does the return window close?"];
const box = el("input", { id: "q", type: "text", autocomplete: "off", placeholder: "Or type your own" });
const askIt = (q: string) => { state.asked = q; box.value = q; flow.redraw(); show(".reply"); if (q) flow.say(replyTo(q).spoken); };
/** The same reply, as data. */
function asSoftware(r: Reply): HTMLElement {
  return el("details", { class: "software", open: !!document.querySelector<HTMLDetailsElement>(".software")?.open }, el("summary", {}, "See what an AI would be given"), el("pre", { id: "record", tabindex: "0", "aria-label": "This answer as JSON" }, JSON.stringify(recordOf(state.asked, r), null, 1)));
}
/** Lines that may have nothing to do with the question. They look like a list of quotes, never like the answer. */
const nearLines = (near: Near[]) => [
  el("h2", { id: "near-h" }, MAY_NOT),
  el("ul", { class: "lines near", "aria-labelledby": "near-h" }, ...near.map(({ line, source, replacedBy }) => el("li", {}, el("q", {}, line.text), el("small", {}, `${source.title}, ${source.date.slice(0, 4)}`), replacedBy ? el("p", { class: "replaced" }, `A newer document replaced this: “${replacedBy.text}”`) : null))),
];
function drawReply(r: Reply): HTMLElement {
  if (r.lead) return el("div", { class: "reply" }, el("p", { class: "big" }, ...lines(r.headline)), quoteLines(r.lead));
  return el("div", { class: "reply none" }, el("p", { class: "big" }, r.headline),
    ...(r.near ? nearLines(r.near) : r.detail.map((t) => el("p", {}, t))),
    r.instead ? el("button", { type: "button", id: "works", class: "link", onclick: () => { askIt(r.instead!); box.focus({ preventScroll: true }); } }, r.instead) : null);
}
const drawAsk = (): Kid[] => [
  ...title("Now ask your own.", "The last one has no answer on file."),
  el("div", { class: "asking" },
    el("div", {}, el("div", { class: "tries", role: "group", "aria-label": "Questions to try" }, ...TRY.map((t, i) => el("button", { type: "button", id: `t-${i}`, "aria-pressed": String(state.asked === t), onclick: () => askIt(t) }, t))),
      el("form", { onsubmit: (e) => { e.preventDefault(); askIt(box.value.trim()); } }, el("label", { for: "q", class: "sr" }, "Your question"), box, el("button", { type: "submit", id: "ask-btn" }, "Ask"))),
    state.asked && el("div", {}, drawReply(replyTo(state.asked)), asSoftware(replyTo(state.asked)),
      el("p", { class: "behind" }, el("a", { href: "first-version/#/work", target: "_blank", rel: "noopener", id: "workflow" }, "See how a page gets approved", el("span", { class: "sr" }, " (opens in a new tab)")), " (first version)"))),
  state.asked && onward(),
];

/* ---------- the path ---------- */
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  about: "A demo by Jesse Liebman. It shows how to answer from sources, and admit the gaps.",
  note: "Pillow Fort is made up, and so are its numbers.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.cap ? 2 : 0),
  picked: () => state.cap,
  restore: (id) => { if (id !== state.cap && CAPABILITIES.some((c) => c.id === id)) choose(id); else if (!CAPABILITIES.some((c) => c.id === id)) state.cap = ""; },
  steps: [
    { id: "question", label: "Your question", draw: drawPick, next: () => (state.cap ? { label: "Back to the answer" } : "Pick a question.") },
    { id: "answer", label: "The answer", draw: drawAnswer, next: () => ({ label: "Ask your own question" }) },
    { id: "ask", label: "Ask your own", draw: drawAsk, next: () => (state.asked ? { again: () => flow.go(0) } : "Press a question.") },
  ],
});
flow.start();
