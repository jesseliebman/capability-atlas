import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./style.css";
import { el } from "../../src/ui/dom";
import { CAPABILITIES, claim, claimsFor, COMPANY, FIELD_LABEL, lineById, SCENES, SOURCES, type Claim, type Field } from "./corpus";
import { ask, MIN_JOINS, OFFER_JOINS, planTest, readTest, searchScenes } from "./logic";

type Kid = Node | string | null | undefined | false;
const state = { cap: "holdout", depth: "short" as "short" | "full", sources: false, scene: SCENES.length - 1, held: 500, view: "page" as "page" | "record" | "machine", claim: "C04", asked: "How long does a promo test take?" };
const n = (x: number) => Math.round(x).toLocaleString("en-US");
const live = el("p", { class: "sr", role: "status" });
const say = (t: string) => { live.textContent = t; };
const NS = "http://www.w3.org/2000/svg";
const svg = (tag: string, attrs: Record<string, string | number>, ...kids: SVGElement[]) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  e.append(...kids);
  return e;
};

/* ---------- sources: every claim can show the line it came from ---------- */
const dialog = el("dialog", { "aria-labelledby": "src-h" });
function sourceLines(c: Claim): HTMLElement {
  return el("ul", { class: "lines" }, ...c.cites.map((id) => {
    const l = lineById.get(id)!;
    return el("li", {}, el("q", {}, l.text), el("small", {}, `${l.source.title}, ${l.source.kind.toLowerCase()}, ${l.source.date} (${id})`));
  }), c.note ? el("li", { class: "conflict" }, el("b", {}, "Two sources disagreed. "), c.note) : null);
}
function openSource(c: Claim) {
  dialog.replaceChildren(el("h2", { id: "src-h" }, "Where this came from"), el("p", { class: "said" }, c.text), sourceLines(c), el("button", { class: "btn", type: "button", onclick: () => dialog.close() }, "Close"));
  dialog.showModal();
}
const mark = (c: Claim) => el("button", { class: "mark", type: "button", "aria-label": `Source for: ${c.text}`, onclick: () => openSource(c) }, c.cites.join(" "));
const said = (c: Claim): Kid[] => [c.text, " ", mark(c)];

/* ---------- header ---------- */
const depthBtn = (v: "short" | "full", t: string) => el("button", { type: "button", "aria-pressed": String(state.depth === v), onclick: (e) => { state.depth = v; for (const b of (e.currentTarget as HTMLElement).parentElement!.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); document.querySelectorAll<HTMLDetailsElement>("details.more").forEach((d) => { d.open = v === "full"; }); say(v === "full" ? "Full detail is open." : "Short version."); } }, t);
const header = el("header", { class: "top" },
  el("a", { class: "brand", href: "#main" }, COMPANY, el("span", {}, " Measurement")),
  el("nav", { "aria-label": "Sections" }, ...[["#test", "How a test works"], ["#plan", "Can you test it?"], ["#knowledge", "Behind the page"], ["#ask", "Ask"]].map(([h, t]) => el("a", { href: h! }, t!))),
  el("div", { class: "tools" },
    el("div", { class: "seg", role: "group", "aria-label": "How much detail" }, depthBtn("short", "Short"), depthBtn("full", "Full detail")),
    el("button", { type: "button", id: "src-toggle", class: "toggle", "aria-pressed": "false", onclick: (e) => { state.sources = !state.sources; document.body.classList.toggle("show-sources", state.sources); (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(state.sources)); say(state.sources ? "Sources are shown beside every statement." : "Sources hidden."); } }, "Show sources")));

/* ---------- hero: the lanes are the menu ---------- */
const H = 78, R0 = 36, W = R0 + CAPABILITIES.length * H;
const bend = svg("svg", { class: "bend", width: W, height: 1200, viewBox: `0 0 ${W} 1200`, "aria-hidden": "true" });
const arc = (r: number) => `M0 ${1200 - W + r} A${r} ${r} 0 0 0 ${r} ${1200 - W} V0`;
const fills = CAPABILITIES.map((_, i) => svg("path", { d: arc(R0 + (i + 0.5) * H), fill: "none", "stroke-width": H, class: "fill" }));
bend.append(...fills, ...Array.from({ length: CAPABILITIES.length + 1 }, (_, i) => svg("path", { d: arc(R0 + i * H), fill: "none", class: "line" })));
const lanes = CAPABILITIES.map((c, i) => el("button", { type: "button", class: "lane", "data-cap": c.id, "aria-pressed": "false", onclick: () => { pick(c.id); say(`${c.name}. ${claim(c.id, "answer").text}`); } }, el("span", { class: "no", "aria-hidden": "true" }, String(i + 1)), el("span", {}, c.question)));
const panel = el("section", { class: "panel", "aria-label": "What this team can do for that question" });

function drawPanel() {
  const cap = CAPABILITIES.find((c) => c.id === state.cap)!;
  const fact = (f: Field) => el("div", { class: "fact" }, el("h3", {}, FIELD_LABEL[f]), el("p", {}, ...said(claim(cap.id, f))));
  panel.replaceChildren(el("div", { class: "in" },
    el("div", { class: "lead" }, el("p", { class: "ask-for" }, "Ask for a ", el("b", {}, cap.name.toLowerCase())), el("h2", {}, claim(cap.id, "answer").text), mark(claim(cap.id, "answer"))),
    el("div", { class: "facts" }, fact("time"), fact("need"), fact("notFor")),
    el("details", { class: "more", open: state.depth === "full" }, el("summary", {}, "For the people doing the work"), el("div", { class: "facts two" }, fact("method"), fact("limit")))));
}

/* ---------- walkthrough ---------- */
const pen = (lane: number) => svg("svg", { viewBox: "0 0 104 54", class: "pen", "aria-hidden": "true" }, ...Array.from({ length: 50 }, (_, i) => svg("circle", { cx: 7 + (i % 10) * 10, cy: 7 + Math.floor(i / 10) * 10, r: 3.7, class: (i * 7 + lane * 3) % 5 < 2 ? "a" : "b" })));
const bars = [el("div", { class: "bar" }), el("div", { class: "bar" })];
const gap = el("div", { class: "gap" });
const laneRow = (i: number, name: string) => el("div", { class: `run r${i}` }, el("p", { class: "run-name" }, name), el("div", { class: "strip" }, pen(i) as unknown as Node, el("div", { class: "track" }, bars[i]!, i === 0 && gap)));
const race = el("div", { class: "race", role: "img" }, laneRow(0, "Offer lane"), laneRow(1, "Held-back lane"));
const sceneLines = SCENES.map((s, i) => el("li", {}, el("button", { type: "button", class: "scene", onclick: () => { stop(); resetHeld(); setScene(i, true); } }, el("b", {}, s.title), el("span", {}, s.text))));
const find = el("input", { id: "find", type: "search", autocomplete: "off", oninput: () => { const hits = searchScenes(find.value); sceneLines.forEach((li, i) => li.classList.toggle("hit", hits.includes(i))); found.textContent = !find.value.trim() ? "" : hits.length ? `${hits.length} of ${SCENES.length} steps mention it` : "No step mentions that"; if (hits.length) setScene(hits[0]!); } });
const found = el("p", { class: "found", role: "status" });
let timer = 0;
const play = el("button", { class: "btn", type: "button", onclick: () => { if (timer) return stop(); resetHeld(); setScene(0, true); play.textContent = "Pause"; timer = window.setInterval(() => { if (state.scene >= SCENES.length - 1) stop(); else setScene(state.scene + 1, true); }, 3200); } }, "Play the five steps");
function stop() { window.clearInterval(timer); timer = 0; play.textContent = "Play the five steps"; }
function setScene(i: number, announce = false) {
  state.scene = i;
  sceneLines.forEach((li, j) => li.firstElementChild!.setAttribute("aria-current", j === i ? "step" : "false"));
  drawRace();
  if (announce) say(`${SCENES[i]!.title}. ${SCENES[i]!.text}`);
}
const heldOut = el("output", { for: "held" });
const verdict = el("div", { class: "verdict" });
const held = el("input", { id: "held", type: "range", min: 100, max: 700, step: 10, value: "500", oninput: () => { stop(); state.held = Number(held.value); setScene(SCENES.length - 1); } });
/** The transcript describes the original test, so choosing a step puts its numbers back. */
function resetHeld() { state.held = 500; held.value = "500"; }
function drawRace() {
  const r = readTest(state.held), w = (x: number) => `${(x / 720) * 100}%`;
  race.dataset.scene = String(state.scene);
  const counted = state.scene >= 3;
  bars[0]!.style.width = counted ? w(OFFER_JOINS) : "0";
  bars[1]!.style.width = counted ? w(state.held) : "0";
  bars[0]!.textContent = counted ? `${OFFER_JOINS} joined` : "";
  bars[1]!.textContent = counted ? `${state.held} joined` : "";
  const showGap = state.scene === 4 && r.extra > 0;
  gap.style.left = w(state.held);
  gap.style.width = showGap ? w(r.extra) : "0";
  race.setAttribute("aria-label", counted ? `${OFFER_JOINS} joined in the offer lane, ${state.held} in the held-back lane${state.scene === 4 ? `, a gap of ${r.extra}` : ""}.` : SCENES[state.scene]!.text);
  verdict.classList.toggle("wait", state.scene < 4);
  heldOut.textContent = String(state.held);
  held.setAttribute("aria-valuetext", `${state.held} people were coming anyway`);
  verdict.replaceChildren(
    el("p", { class: "big" }, !r.clear ? "Too close to call." : r.extra > 0 ? `The promo earned about ${r.extra} of the ${OFFER_JOINS}.` : "The promo did worse than doing nothing."),
    el("p", {}, `The likely range is ${n(r.low)} to ${n(r.high)} extra sign-ups. `, !r.clear ? "It includes zero, so this test cannot say the promo worked." : r.extra > 0 ? `A dashboard would still report ${OFFER_JOINS}.` : "A dashboard would still call it a success."));
}

/* ---------- planner ---------- */
const slider = (id: string, label: string, min: number, max: number, step: number, value: number, show: (v: number) => string) => {
  const out = el("output", { for: id }, show(value));
  const input = el("input", { id, type: "range", min, max, step, value: String(value), "aria-valuetext": show(value), oninput: () => { out.textContent = show(Number(input.value)); input.setAttribute("aria-valuetext", show(Number(input.value))); drawPlan(); } });
  return { input, row: el("div", { class: "field" }, el("label", { for: id }, label), out, input) };
};
const reach = slider("reach", "People who would see it each week", 500, 20000, 500, 5000, n);
const base = slider("base", "Share who join today", 1, 20, 1, 10, (v) => `${v}%`);
const lift = slider("lift", "Smallest improvement worth paying for", 5, 50, 5, 20, (v) => `${v}% more`);
const planOut = el("div", { class: "plan-out", role: "status" });
function drawPlan() {
  const p = planTest(Number(reach.input.value), Number(base.input.value) / 100, Number(lift.input.value) / 100)!;
  const word = { go: "Test it.", plan: "Testable, if you can wait.", no: "Don't test this one." }[p.verdict];
  const why = { go: "Call us before launch and we will hold a group back.", plan: "Start early, or look for a bigger change to test.", no: "You would wait too long for an answer. Try a bigger change, a wider audience, or a retention read instead." }[p.verdict];
  planOut.dataset.verdict = p.verdict;
  planOut.replaceChildren(el("p", { class: "weeks" }, el("b", {}, p.weeks > 104 ? "2+ years" : `${p.weeks} weeks`)), el("p", { class: "big" }, word), el("p", {}, why),
    el("details", { class: "more", open: state.depth === "full" }, el("summary", {}, "How this is worked out"), el("p", {}, `At least ${n(p.perLane)} people in each lane gives an 80% chance of seeing a real improvement of this size, with a 5% chance of a false alarm. We also wait for ${MIN_JOINS} sign-ups and never stop before two weeks. This plan would see about ${n(p.joins)} sign-ups.`)));
}

/* ---------- behind the page ---------- */
const behind = el("div", { class: "behind" });
const VIEWS = [["page", "As a page"], ["record", "As a record"], ["machine", "As a machine reads it"]] as const;
function drawBehind() {
  const cap = CAPABILITIES.find((c) => c.id === state.cap)!, cs = claimsFor(cap.id);
  if (!cs.some((c) => c.id === state.claim)) state.claim = cs[0]!.id;
  const cur = cs.find((c) => c.id === state.claim)!;
  const cited = new Set(cur.cites);
  const setClaim = (id: string) => () => { state.claim = id; drawBehind(); document.getElementById(`cl-${id}`)?.focus(); say(`From ${cs.find((c) => c.id === id)!.cites.join(" and ")}.`); };
  const pickBtn = (c: Claim, ...kids: Kid[]) => el("button", { type: "button", id: `cl-${c.id}`, class: "cl", "aria-pressed": String(c.id === cur.id), onclick: setClaim(c.id) }, ...kids);
  const body = state.view === "machine"
    ? el("pre", { tabindex: "0", "aria-label": "The record as JSON" }, JSON.stringify({ capability: cap.name, answers: cap.question, claims: cs.map((c) => ({ id: c.id, field: c.field, text: c.text, cites: c.cites })) }, null, 1))
    : el("div", { class: state.view }, ...cs.map((c) => (state.view === "page" ? pickBtn(c, c.text) : pickBtn(c, el("b", {}, FIELD_LABEL[c.field]), el("span", {}, c.text), el("code", {}, c.cites.join(" "))))));
  const tab = ([v, t]: (typeof VIEWS)[number]) => el("button", { type: "button", id: `v-${v}`, "aria-pressed": String(state.view === v), onclick: () => { state.view = v; drawBehind(); document.getElementById(`v-${v}`)?.focus(); } }, t);
  behind.replaceChildren(
    el("div", { class: "col scraps" }, el("h3", {}, "What was lying around"), ...SOURCES.map((s) => {
      const on = s.lines.some((l) => cited.has(l.id));
      return el("article", { class: `scrap${on ? " on" : ""}` }, el("h4", {}, s.title), el("p", { class: "meta" }, `${s.kind}, ${s.date}`), ...s.lines.filter((l) => cited.has(l.id) || (l.supersededBy && cited.has(l.supersededBy))).map((l) => el("p", { class: l.supersededBy ? "old" : "line" }, l.supersededBy ? el("s", {}, l.text) : el("mark", {}, l.text), l.supersededBy ? " Replaced by a newer source." : null)));
    })),
    el("div", { class: "col" }, el("h3", {}, `What it became: ${cap.name.toLowerCase()}`), el("div", { class: "seg", role: "group", "aria-label": "Three ways to read the same record" }, ...VIEWS.map(tab)), body,
      state.view === "machine" ? el("p", { class: "hint" }, "The question box below quotes from this same record. Any other tool could too.") : el("p", { class: "hint" }, "Choose a sentence. The scraps it came from light up."),
      cur.note && state.view !== "machine" ? el("p", { class: "conflict" }, el("b", {}, "Two sources disagreed. "), cur.note) : null));
}

/* ---------- ask ---------- */
const box = el("input", { id: "q", type: "text", autocomplete: "off", value: state.asked });
const reply = el("div", { class: "reply" });
function drawReply() {
  const a = ask(state.asked);
  if (!a.ok) {
    reply.replaceChildren(el("p", { class: "big" }, "Nobody here has written that down."), el("p", {}, a.missing.length ? `Nothing in the knowledge base covers ${a.missing.map((m) => `"${m}"`).join(" or ")}, so there is no answer to show. ` : "Ask about something this team does. ", "This team can help with these:"), el("ul", {}, ...CAPABILITIES.map((c) => el("li", {}, c.question))));
    say("No answer in the knowledge base.");
    return;
  }
  reply.replaceChildren(el("p", { class: "from" }, a.cap.name), el("p", { class: "big" }, a.lead.text), sourceLines(a.lead), el("details", { class: "more", open: state.depth === "full" }, el("summary", {}, "Also on record"), el("ul", {}, ...a.more.map((c) => el("li", {}, ...said(c))))));
  say(a.lead.text);
}
const askIt = (q: string) => { state.asked = q; box.value = q; drawReply(); };
const TRY = ["How small is too small for a test?", "Which active member number is right?", "What do you need for a budget question?", "Who should we hire next?"];

function pick(id: string) {
  state.cap = id;
  CAPABILITIES.forEach((c, i) => { lanes[i]!.setAttribute("aria-pressed", String(c.id === id)); fills[i]!.classList.toggle("on", c.id === id); });
  drawPanel(); drawBehind();
}

document.getElementById("app")!.append(
  el("p", { class: "proto" }, el("b", {}, "Concept prototype. "), `${COMPANY} is a fictional chain of fitness clubs. Its people, numbers and documents are invented.`),
  header,
  el("main", { id: "main", tabindex: "-1" },
    el("section", { class: "hero" }, el("div", { class: "hero-in" }, el("h1", {}, "Bring us the question before the budget."), el("p", { class: "sub" }, "We are the measurement team. Pick the question closest to yours and see what we can tell you, how fast, and when to skip us.")), el("div", { class: "oval" }, el("div", { class: "lanes", role: "group", "aria-label": "Pick a question" }, ...lanes), bend as unknown as Node)),
    panel,
    el("section", { class: "sky", id: "test" }, el("div", { class: "in" }, el("h2", {}, "Same start line. One difference."), el("p", { class: "sub" }, "How we tell what a promo earned from what was coming anyway."),
      el("div", { class: "walk" }, el("div", {}, race, el("div", { class: "field held" }, el("label", { for: "held" }, "What if a different number were coming anyway?"), heldOut, held), verdict),
        el("div", { class: "script" }, el("div", { class: "script-top" }, play, el("div", { class: "finder" }, el("label", { for: "find" }, "Search the transcript"), find)), found, el("ol", {}, ...sceneLines))))),
    el("section", { class: "white", id: "plan" }, el("div", { class: "in split" }, el("div", {}, el("h2", {}, "Can you test it?"), el("p", { class: "sub" }, "Find out in ten seconds, before you book the meeting."), reach.row, base.row, lift.row), planOut)),
    el("section", { class: "ink", id: "knowledge" }, el("div", { class: "in" }, el("h2", {}, "None of this was written for you."), el("p", { class: "sub" }, "It was in an exit interview, a chat thread, a ticket export and an old deck. We pulled out what held up, settled what conflicted, and kept the receipt for every sentence."), behind)),
    el("section", { class: "white", id: "ask" }, el("div", { class: "in split" }, el("div", {}, el("h2", {}, "Ask it yourself."), el("p", { class: "sub" }, "You get a sentence someone stands behind, with its source. If nobody wrote it down, you get told that."),
      el("form", { onsubmit: (e) => { e.preventDefault(); askIt(box.value.trim()); } }, el("label", { for: "q" }, "Your question"), el("div", { class: "row" }, box, el("button", { class: "btn", type: "submit" }, "Ask"))),
      el("div", { class: "tries" }, ...TRY.map((t) => el("button", { type: "button", onclick: () => askIt(t) }, t))), el("p", { class: "hint" }, "This finds and quotes. It does not write answers, and no AI model is called.")), reply))),
  el("footer", {}, el("div", { class: "in" }, el("p", {}, "A design prototype for Capability Atlas, by Jesse Liebman. The live app is a separate, earlier design."), el("a", { href: "https://github.com/jesseliebman/capability-atlas" }, "Code on GitHub"))),
  dialog, live);
document.querySelector<HTMLAnchorElement>("a.skip")!.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("main")!.focus(); });

pick(state.cap);
setScene(state.scene);
drawPlan();
drawReply();
live.textContent = "";
