import "./style.css";
import { el } from "../../src/ui/dom";
import { CAPABILITIES, claim, claimsFor, FIELD_LABEL, GAPS, lineById, SCENES, SOURCES, type Claim, type Field } from "./corpus";
import { createFlow, title, type Kid } from "./flow";
import { createIntro } from "./intro";
import { ask, MIN_CLICKS, NEW_CLICKS, planTest, readTest, searchScenes } from "./logic";

const state = { cap: "", claim: "", scene: 0, held: 500, asked: "" };
const n = (x: number) => Math.round(x).toLocaleString("en-US");
const cap = () => CAPABILITIES.find((c) => c.id === state.cap) ?? CAPABILITIES[0]!;

const NS = "http://www.w3.org/2000/svg";
const svg = (tag: string, attrs: Record<string, string | number>, ...kids: SVGElement[]) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  e.append(...kids);
  return e;
};

/** Whatever a press changes has to be on the screen. */
const show = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "nearest", behavior: "instant" });

/* ---------- 1. pick a question ---------- */
function pick(id: string) {
  state.cap = id;
  state.claim = claimsFor(id)[0]!.id;
  state.scene = 0; state.held = 500;
  flow.go(1);
}
const drawPick = (): Kid[] => [
  ...title("You're about to rebuild a page. What do you want to know first?", "You work at Pillow Fort, a made-up site that reviews mattresses, and when a reader buys one the store pays you. There's a team that tests pages, and they can answer one of these. Pick the one you'd ask."),
  el("div", { class: "lanes", role: "group", "aria-label": "Pick a question" }, ...CAPABILITIES.map((c) => el("button", { type: "button", class: "lane", id: `q-${c.id}`, "aria-pressed": String(state.cap === c.id), onclick: () => pick(c.id) }, el("span", {}, c.question), el("span", { class: "arrow", "aria-hidden": "true" }, "→")))),
];

/* ---------- 2. the answer ---------- */
const drawAnswer = (): Kid[] => {
  const fact = (f: Field) => el("div", { class: "fact" }, el("h2", {}, FIELD_LABEL[f]), el("p", {}, claim(cap().id, f).text));
  return [
    el("p", { class: "asked" }, "You asked: ", el("b", {}, cap().question)),
    el("p", { class: "lead-in" }, "Here's what the team would find out for you:"),
    ...title(claim(cap().id, "answer").text),
    el("div", { class: "facts" }, fact("time"), fact("need"), fact("notFor")),
  ];
};

/* ---------- 3. who says so ---------- */
const quoteLines = (c: Claim) => el("ul", { class: "lines" }, ...c.cites.map((id) => {
  const l = lineById.get(id)!;
  return el("li", {}, el("q", {}, l.text), el("small", {}, `${l.source.title}, ${l.source.date.slice(0, 4)}`));
}), c.note ? el("li", { class: "conflict" }, el("b", {}, "Two of them disagreed. "), c.note) : null);

const drawSources = (): Kid[] => {
  const cs = claimsFor(cap().id), lit = new Set((cs.find((c) => c.id === state.claim)?.cites ?? []).map((id) => lineById.get(id)!.source.id));
  const used = new Set(cs.flatMap((c) => c.cites.map((id) => lineById.get(id)!.source.id))).size;
  return [
    ...title("Who says so?", `That answer was never in one place. It was in ${used} different documents, and nobody had put them together. Press any sentence to see who said it.`),
    el("div", { class: "says" },
      el("ul", { class: "claims" }, ...cs.map((c) => {
        const open = c.id === state.claim;
        return el("li", { class: open ? "open" : "" },
          el("button", { type: "button", id: `cl-${c.id}`, class: "cl", "aria-expanded": String(open), onclick: () => { state.claim = open ? "" : c.id; flow.redraw(); show(".claims .open"); } }, el("small", {}, FIELD_LABEL[c.field]), c.text),
          open && quoteLines(c));
      })),
      el("div", { class: "pile" }, el("h2", {}, "The pile it came from"), el("ul", {}, ...SOURCES.map((s) => el("li", { class: lit.has(s.id) ? "on" : "" }, s.title, lit.has(s.id) && el("span", { class: "sr" }, " (used for the open sentence)")))),
        el("p", { class: "missing" }, el("b", {}, "Still missing. "), GAPS[cap().id]!))),
  ];
};

/* ---------- 4. how they find out ---------- */
/** Named for what happens when you press it. */
const SCENE_NEXT = ["Flip a coin for each reader", "Show one half the new page", "Count who went to a store", "See who gets the credit"];
const people = (lane: number) => svg("svg", { viewBox: "0 0 104 54", class: "pen", "aria-hidden": "true" }, ...Array.from({ length: 50 }, (_, i) => svg("circle", { cx: 7 + (i % 10) * 10, cy: 7 + Math.floor(i / 10) * 10, r: 3.7, class: (i * 7 + lane * 3) % 5 < 2 ? "a" : "b" })));
const bars = [el("div", { class: "track-bar" }), el("div", { class: "track-bar" })];
const gap = el("div", { class: "gap" });
const names = [el("p", { class: "run-name" }), el("p", { class: "run-name" })];
const laneRow = (i: number) => el("div", { class: `run r${i}` }, names[i]!, el("div", { class: "strip" }, people(i) as unknown as Node, el("div", { class: "track" }, bars[i]!, i === 0 && gap)));
const race = el("div", { class: "race", role: "img" }, laneRow(0), laneRow(1));
const heldOut = el("output", { for: "held" });
const verdict = el("div", { class: "verdict", role: "status" });
const held = el("input", { id: "held", type: "range", min: 100, max: 700, step: 10, value: "500", oninput: () => { state.held = Number(held.value); drawRace(); } });
const slider = el("div", { class: "field" }, el("label", { for: "held" }, "Your turn. Drag this to change how many readers were going to a store anyway."), heldOut, held);

function drawRace() {
  const r = readTest(state.held), w = (x: number) => `${(x / 720) * 100}%`, counted = state.scene >= 3, last = state.scene === 4;
  race.dataset.scene = String(state.scene);
  names[0]!.textContent = state.scene === 0 ? "Everybody, together" : state.scene === 1 ? "Heads: 5,000 readers" : "Saw the new page";
  names[1]!.textContent = state.scene === 0 ? "" : state.scene === 1 ? "Tails: 5,000 readers" : "Saw the old page";
  bars[0]!.style.width = counted ? w(NEW_CLICKS) : "0";
  bars[1]!.style.width = counted ? w(state.held) : "0";
  bars[0]!.textContent = counted ? `${NEW_CLICKS} went` : "";
  bars[1]!.textContent = counted ? `${state.held} went` : "";
  gap.style.left = w(state.held);
  gap.style.width = last && r.extra > 0 ? w(r.extra) : "0";
  race.setAttribute("aria-label", counted ? `${NEW_CLICKS} went to a store from the new page, ${state.held} from the old page${last ? `, a gap of ${r.extra}` : ""}.` : SCENES[state.scene]!.text);
  held.value = String(state.held);
  heldOut.textContent = String(state.held);
  held.setAttribute("aria-valuetext", `${state.held} readers were going anyway`);
  verdict.replaceChildren(
    el("p", { class: "big" }, !r.clear ? "Too close to call." : r.extra > 0 ? `The new page earned about ${r.extra} of the ${NEW_CLICKS}.` : "The new page did worse than the old one."),
    el("p", {}, !r.clear ? "With a gap this small, it could just be luck, so nobody should say the page worked." : r.extra > 0 ? `The dashboard would still give it credit for all ${NEW_CLICKS}, which is why you ask.` : `The dashboard would still show ${NEW_CLICKS} and call it a win.`));
}
const drawTest = (): Kid[] => {
  const s = SCENES[state.scene]!, last = state.scene === SCENES.length - 1;
  drawRace();
  return [
    state.cap !== "test" && el("p", { class: "lead-in first" }, "Take one example: a new page that just went live."),
    ...title(last ? "So how much did the new page really earn?" : "How would they know the new page did it?"),
    el("p", { class: "scene-line" }, el("b", {}, `${s.title}. `), s.text),
    el("div", { class: `walk${last ? " last" : ""}` }, race, last && el("div", { class: "yours" }, verdict, slider)),
  ];
};

/* ---------- 5. ask your own ---------- */
const TRY = ["How small is too small for a test?", "Which revenue number is right?", "What do you need to pick what to fix?", "Who should we hire next?"];
const box = el("input", { id: "q", type: "text", autocomplete: "off", placeholder: "Or type your own question" });
const askIt = (q: string) => { state.asked = q; box.value = q; flow.redraw(); show(".reply"); const a = q ? ask(q) : null; if (a) flow.say(a.ok ? a.lead.text : "Nobody here has written that down."); };
function reply(): HTMLElement {
  if (!state.asked) return el("div", { class: "reply empty" }, el("p", {}, "The answer shows up here, with the name of the document it came from."));
  const a = ask(state.asked);
  if (a.ok) return el("div", { class: "reply" }, el("p", { class: "big" }, a.lead.text), quoteLines(a.lead));
  return el("div", { class: "reply" }, el("p", { class: "big" }, "Nobody here has written that down."), el("p", {}, a.missing.length ? `There's nothing in the pile about ${a.missing.map((m) => `"${m}"`).join(" or ")}, so it tells you that instead of making something up.` : "Try asking about something this team does."));
}

const planField = (id: string, label: string, min: number, max: number, step: number, value: number, show: (v: number) => string) => {
  const out = el("output", { for: id }, show(value));
  const input = el("input", { id, type: "range", min, max, step, value: String(value), "aria-valuetext": show(value), oninput: () => { out.textContent = show(Number(input.value)); input.setAttribute("aria-valuetext", show(Number(input.value))); drawPlan(); } });
  return { input, row: el("div", { class: "field" }, el("label", { for: id }, label), out, input) };
};
const reach = planField("reach", "Visitors to the page each week", 500, 20000, 500, 5000, n);
const base = planField("base", "Share who go on to a store today", 1, 20, 1, 10, (v) => `${v}%`);
const lift = planField("lift", "Smallest improvement worth the work", 5, 50, 5, 20, (v) => `${v}% more`);
const planOut = el("div", { class: "plan-out", role: "status" });
function drawPlan() {
  const p = planTest(Number(reach.input.value), Number(base.input.value) / 100, Number(lift.input.value) / 100)!;
  planOut.replaceChildren(
    el("p", { class: "big" }, { go: `Test it. You'd know in ${p.weeks} weeks.`, plan: `You can test it, if you can wait ${p.weeks} weeks.`, no: "Don't test this one." }[p.verdict]),
    el("p", {}, p.verdict === "no" ? "You'd wait too long for an answer. Try a bigger change or a busier page." : `That's at least ${n(p.perLane)} readers in each half, which gives you an 80% chance of catching an improvement this size. It also waits for ${MIN_CLICKS} clicks.`));
}
drawPlan();
const find = el("input", { id: "find", type: "search", autocomplete: "off", oninput: () => { const hits = searchScenes(find.value); script.querySelectorAll("li").forEach((li, i) => li.classList.toggle("hit", hits.includes(i))); found.textContent = !find.value.trim() ? "" : hits.length ? `${hits.length} of ${SCENES.length} steps mention it` : "No step mentions that"; } });
const found = el("p", { role: "status" });
const script = el("ol", { class: "script" }, ...SCENES.map((s) => el("li", {}, el("b", {}, `${s.title}. `), s.text)));
/** Kept out of the way of the main path, and built once so they stay as you left them. */
const machine = el("pre", { tabindex: "0", "aria-label": "The facts as JSON" });
const extras = el("div", { class: "extras" }, el("h2", {}, "For anybody who wants to dig"),
  el("details", {}, el("summary", {}, "Could your own page be tested?"), el("div", { class: "plan" }, el("div", {}, reach.row, base.row, lift.row), planOut)),
  el("details", {}, el("summary", {}, "Read the coin-flip story as text"), el("label", { for: "find" }, "Search it"), find, found, script),
  el("details", {}, el("summary", {}, "See the facts the way a machine reads them"), machine));

const drawAsk = (): Kid[] => {
  machine.textContent = JSON.stringify({ capability: cap().name, answers: cap().question, missing: GAPS[cap().id], claims: claimsFor(cap().id).map((c) => ({ id: c.id, field: c.field, text: c.text, cites: c.cites })) }, null, 1);
  return [
    ...title("Now ask it something yourself.", "Press one of these. The last one is there on purpose, because nobody at Pillow Fort ever wrote that down, and it should tell you so."),
    el("div", { class: "asking" },
      el("div", {}, el("div", { class: "tries", role: "group", "aria-label": "Questions to try" }, ...TRY.map((t, i) => el("button", { type: "button", id: `t-${i}`, "aria-pressed": String(state.asked === t), onclick: () => askIt(t) }, t))),
        el("form", { onsubmit: (e) => { e.preventDefault(); askIt(box.value.trim()); } }, el("label", { for: "q", class: "sr" }, "Your question"), box, el("button", { type: "submit", id: "ask-btn" }, "Ask"))),
      reply()),
    state.asked && el("p", { class: "so" }, el("b", {}, "So what? "), "The team's answers used to depend on who you happened to ask. Now anybody gets the same one, they can see who said it, and nobody has to be in the room to explain it."),
    extras,
  ];
};

const startOver = () => { Object.assign(state, { cap: "", claim: "", scene: 0, held: 500, asked: "" }); box.value = ""; };
const intro = createIntro({
  product: "Capability Atlas",
  question: "Who on the team knows the answer?",
  about: "A made-up team left what it knows in slides, chats and goodbye interviews. This app turned that pile into answers, and it shows you who said each one.",
  doing: ["Pick a question.", "Read the answer.", "See who said it, and how they'd find out."],
  stops: [
    { at: ".lanes", title: "Start here", text: "Press any one of these questions." },
    { at: ".bar", title: "Look down here when you're stuck", text: "It tells you what to do. Once you've done it, a yellow button shows up here to move you on." },
    { at: ".path", title: "This is where you are", text: "There are five steps. You can press any step you've already seen to go back." },
    { at: ".claims .open", title: "Press a sentence to see who said it", text: "The quotes open under it. The documents they came from turn yellow.", before: () => { state.cap = CAPABILITIES[0]!.id; state.claim = claimsFor(state.cap)[0]!.id; flow.peek(2); } },
    { at: ".race", title: "Compare these two bars", text: "The top bar is people who saw the new page. The bottom bar is people who saw the old one. Yellow is the difference.", before: () => { state.scene = SCENES.length - 1; flow.peek(3); } },
  ],
  reset: () => { startOver(); flow.rewind(); },
});

/* ---------- the path ---------- */
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  note: "Pillow Fort and its numbers are made up.",
  extra: intro.replay,
  allowed: () => (state.cap ? 4 : 0),
  steps: [
    { id: "question", label: "Your question", draw: drawPick, next: () => (state.cap ? { label: "Back to the answer" } : "Pick a question to start.") },
    { id: "answer", label: "The answer", draw: drawAnswer, next: () => ({ label: "Who says so?" }) },
    { id: "sources", label: "Who says so", draw: drawSources, next: () => ({ label: "See how they find out", go: () => { state.scene = 0; state.held = 500; flow.go(3); } }) },
    {
      id: "test", label: "How they find out", draw: drawTest,
      next: () => (state.scene < SCENES.length - 1 ? { label: SCENE_NEXT[state.scene]!, go: () => { state.scene++; flow.redraw(); flow.say(`${SCENES[state.scene]!.title}. ${SCENES[state.scene]!.text}`); } } : { label: "Ask your own question" }),
      back: () => { if (state.scene === 0) return false; state.scene--; state.held = 500; return true; },
    },
    { id: "ask", label: "Ask your own", draw: drawAsk, next: () => (state.asked ? { label: "Start over", go: () => { startOver(); flow.restart(); } } : "Press a question.") },
  ],
});
flow.start();
intro.start();
