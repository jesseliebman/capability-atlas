import "./style.css";
import { el } from "../../src/ui/dom";
import { CAPABILITIES, claimsFor, COUNTED, FIELD_LABEL, GAPS, lineById, SOURCES, WHAT_IF, type Claim, type Field } from "./corpus";
import { createFlow, PORTFOLIO, title, type Kid } from "./flow";
import { ask, howItWorks, readIf } from "./logic";
import { topicMarkdown, topicRecord } from "./topic";

const state = { cap: "", claim: "", asked: "", supposed: 0 };
const cap = () => CAPABILITIES.find((c) => c.id === state.cap) ?? CAPABILITIES[0]!;

/** Whatever a press changes has to be on the screen. */
const show = (selector: string) => {
  const e = document.querySelector(selector);
  // Something too tall to fit starts at the top, so its beginning is never the part that's cut off.
  e?.scrollIntoView({ block: e.getBoundingClientRect().height > innerHeight - 134 ? "start" : "nearest", behavior: "instant" });
};

/* ---------- 1. pick a question ---------- */
function pick(id: string) {
  // The first sentence starts open to show that they do open. Where there is a slider, that comes first instead.
  Object.assign(state, { cap: id, claim: id === COUNTED.cap ? "" : claimsFor(id)[0]!.id, asked: "", supposed: 0 });
  box.value = "";
  flow.go(1);
}
const drawPick = (): Kid[] => [
  ...title("You're about to rebuild a page. What do you want to know first?", `You work at Pillow Fort, a site that reviews mattresses. The team that tests pages knows the answer, but it's scattered over ${SOURCES.length} documents.`),
  el("div", { class: "lanes", role: "group", "aria-label": "Pick a question" }, ...CAPABILITIES.map((c) => el("button", { type: "button", class: "lane", id: `q-${c.id}`, "aria-pressed": String(state.cap === c.id), onclick: () => pick(c.id) }, el("span", {}, c.question), el("span", { class: "arrow", "aria-hidden": "true" }, "→")))),
];

/* ---------- 2. the answer, and who said it ---------- */
/** What somebody needs before they call the team. The other facts are still there for the question box. */
const SHOWN: Field[] = ["answer", "time", "need", "notFor"];
const shown = () => claimsFor(cap().id).filter((c) => SHOWN.includes(c.field));
/** The documents a set of quoted lines came from. */
const sourcesOf = (cites: readonly string[]) => SOURCES.filter((s) => cites.some((id) => lineById.get(id)!.source.id === s.id));
const quoteLines = (c: Claim) => el("ul", { class: "lines" }, ...c.cites.map((id) => {
  const l = lineById.get(id)!;
  return el("li", {}, el("q", {}, l.text), el("small", {}, `${l.source.title}, ${l.source.date.slice(0, 4)}`));
}), c.note ? el("li", { class: "conflict" }, el("b", {}, "Two of them disagreed. "), c.note) : null);

/** What was counted stays put. The slider only changes what you suppose about it, and what that would mean. */
function drawWhatIf(): HTMLElement {
  const names = (ids: readonly string[]) => sourcesOf(ids).map((s) => s.title).join("; ");
  const bar = (name: string, n: number, cut?: HTMLElement) => el("div", { class: "count-row" }, el("p", {}, `${name}: `, el("b", {}, `${n} went to a store`)), el("div", { class: "count-bar", "aria-hidden": "true", style: `width:${(n / COUNTED.newPage) * 100}%` }, cut));
  const cut = el("div", { class: "cut" }), out = el("output", { for: "whatif" }), result = el("div", { class: "result", role: "status" });
  const input = el("input", { id: "whatif", type: "range", min: 0, max: WHAT_IF.max, step: WHAT_IF.step, value: String(state.supposed), oninput: () => { state.supposed = Number(input.value); update(); } });
  function update() {
    const r = readIf(state.supposed), said = `${r.supposed} more`;
    cut.style.width = `${(r.supposed / COUNTED.newPage) * 100}%`;
    out.textContent = said;
    input.setAttribute("aria-valuetext", said);
    result.classList.toggle("lost", !r.holds);
    result.replaceChildren(el("p", { class: "big" }, r.headline), el("p", {}, r.text));
  }
  update();
  return el("section", { class: "whatif", "aria-labelledby": "whatif-h" },
    el("h2", { id: "whatif-h" }, WHAT_IF.title),
    el("div", { class: "counted" }, el("p", { class: "tag" }, "What was counted"), bar("New page", COUNTED.newPage, cut), bar("Old page", COUNTED.oldPage), el("p", { class: "from" }, `${COUNTED.readersEach.toLocaleString("en-US")} readers saw each one. These are visits, not sales. From: ${names(COUNTED.cites)}.`)),
    el("div", { class: "supposed" }, el("p", { class: "tag" }, "Your what-if"), out, el("label", { for: "whatif" }, WHAT_IF.question), input),
    result,
    el("p", { class: "from" }, WHAT_IF.why, ` From: ${names(WHAT_IF.cites)}.`));
}

const download = (name: string, type: string, text: string) => { const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); URL.revokeObjectURL(a.href); flow.say(`Saved ${name} to your downloads.`); };
/** The whole topic, including what the page leaves out to stay short. */
function drawKnowledge(): HTMLElement {
  const id = cap().id, json = JSON.stringify(topicRecord(id), null, 1), name = `pillow-fort-${id}`;
  return el("details", { class: "knowledge", open: !!document.querySelector<HTMLDetailsElement>(".knowledge")?.open }, el("summary", { id: "knowledge" }, "View the knowledge behind this page"),
    el("p", {}, "Everything on file about this question, the way a search engine or an AI gets it."),
    id === COUNTED.cap && el("div", { class: "sum" }, el("h2", {}, "How the slider works it out"), el("dl", {}, ...howItWorks().flatMap((h) => [el("dt", {}, h.label), el("dd", {}, h.text)]), el("dt", {}, "What it can't tell you"), el("dd", {}, WHAT_IF.caveats.join(" ")))),
    el("div", { class: "saves" }, el("button", { type: "button", id: "save-json", onclick: () => download(`${name}.json`, "application/json", json) }, "Download JSON"), el("button", { type: "button", id: "save-md", onclick: () => download(`${name}.md`, "text/markdown", topicMarkdown(id)) }, "Download Markdown")),
    el("pre", { id: "topic", tabindex: "0", "aria-label": "Everything about this question, as JSON" }, json));
}

const drawAnswer = (): Kid[] => {
  const cs = shown(), tested = cap().id === COUNTED.cap;
  const cites = [...cs.flatMap((c) => c.cites), ...(tested ? [...COUNTED.cites, ...WHAT_IF.cites] : [])];
  const list = (some: Claim[]) => el("ul", { class: "claims" }, ...some.map((c) => {
    const open = c.id === state.claim;
    return el("li", { class: open ? "open" : "" },
      el("button", { type: "button", id: `cl-${c.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.claim = open ? "" : c.id; flow.redraw(); show(".claims .open"); } }, el("small", {}, FIELD_LABEL[c.field]), c.text),
      open && quoteLines(c));
  }));
  return [
    ...title(cap().question, `Here's what the team can tell you, put together from ${sourcesOf(cites).length} documents. Press a sentence to see who said it.`),
    ...(tested ? [list(cs.slice(0, 1)), drawWhatIf(), list(cs.slice(1))] : [list(cs)]),
    el("p", { class: "missing" }, el("b", {}, "Still missing. "), GAPS[cap().id]!),
    drawKnowledge(),
  ];
};

/* ---------- 3. ask your own ---------- */
const TRY = ["How small is too small for a test?", "Which revenue number is right?", "Who should we hire next?"];
const box = el("input", { id: "q", type: "text", autocomplete: "off", placeholder: "Or type your own" });
const askIt = (q: string) => { state.asked = q; box.value = q; flow.redraw(); show(".reply"); const a = q ? ask(q) : null; if (a) flow.say(a.ok ? a.lead.text : "Nobody here has written that down."); };
/** The same fact, from the same file, in the form a search engine or an AI would be given. */
function asSoftware(a: ReturnType<typeof ask>): HTMLElement {
  const record = a.ok
    ? { question: state.asked, answer: a.lead.text, sources: a.lead.cites.map((id) => { const l = lineById.get(id)!; return { title: l.source.title, date: l.source.date, quote: l.text }; }) }
    : { question: state.asked, answer: null, notFound: a.missing };
  return el("details", { class: "software", open: !!document.querySelector<HTMLDetailsElement>(".software")?.open }, el("summary", {}, "What a search engine or an AI gets"), el("pre", { id: "record", tabindex: "0", "aria-label": "This answer as JSON" }, JSON.stringify(record, null, 1)));
}
function reply(): HTMLElement {
  const a = ask(state.asked);
  if (a.ok) return el("div", { class: "reply" }, el("p", { class: "big" }, a.lead.text), quoteLines(a.lead));
  return el("div", { class: "reply" }, el("p", { class: "big" }, "Nobody here has written that down."), el("p", {}, a.missing.length ? `There's nothing about ${a.missing.map((m) => `"${m}"`).join(" or ")}, so it tells you that instead of making something up.` : "Try asking about something this team does."));
}
const drawAsk = (): Kid[] => [
  ...title("Now ask your own.", "Nobody ever wrote down the answer to the last one. See what happens."),
  el("div", { class: "asking" },
    el("div", {}, el("div", { class: "tries", role: "group", "aria-label": "Questions to try" }, ...TRY.map((t, i) => el("button", { type: "button", id: `t-${i}`, "aria-pressed": String(state.asked === t), onclick: () => askIt(t) }, t))),
      el("form", { onsubmit: (e) => { e.preventDefault(); askIt(box.value.trim()); } }, el("label", { for: "q", class: "sr" }, "Your question"), box, el("button", { type: "submit", id: "ask-btn" }, "Ask"))),
    state.asked && el("div", {}, reply(), asSoftware(ask(state.asked)),
      el("p", { class: "behind" }, el("a", { href: "first-version/#/work", target: "_blank", rel: "noopener", id: "workflow" }, "See how a page gets written, checked and approved", el("span", { class: "sr" }, " (opens in a new tab)")), ", in the first version."))),
];

/* ---------- the path ---------- */
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  note: "Pillow Fort is made up, and so are its numbers.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.cap ? 2 : 0),
  steps: [
    { id: "question", label: "Your question", draw: drawPick, next: () => (state.cap ? { label: "Back to the answer" } : "Pick a question.") },
    { id: "answer", label: "The answer", draw: drawAnswer, next: () => ({ label: "Ask your own question" }) },
    { id: "ask", label: "Ask your own", draw: drawAsk, next: () => (state.asked ? { again: () => flow.go(0) } : "Press a question.") },
  ],
});
flow.start();
