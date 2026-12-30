import "./style.css";
import "./menu.css";
import { el, mini } from "./dom";
import { arrived, coupon, decided, fact, FACTS, FILE, fromAddress, toAddress, type FactId, type Kept } from "./arrived";
import { GAP_QUESTION, reply, TRY, type Reply } from "./ask";
import { asText } from "./machine";
import { createFlow, onward, PORTFOLIO, title, type Kid } from "./flow";
import { ANSWER, ASKED, ASKED_UNDER, DID, GAP, item as listed, ITEMS, MORE, NEXT, question, QUESTIONS, under, type Item, type QuestionId } from "./content";

/** `skipped` is a visit that starts past the pile, from a link or a reload. Nothing is known about that hunt, so nothing is said about it. */
const state = { opened: new Set<string>(), skipped: false, file: "", question: "" as QuestionId | "", part: "", found: "", presses: 0, asked: "", kept: {} as Kept, machine: false };
/** The new file is on the menu once somebody has put it there. */
const item = (id: string) => (id === "online" ? arrived(state.kept) : id === ANSWER ? coupon(state.kept).item : listed(id));
const menuUnder = (q: string) => [...under(q).map((i) => item(i.id)!), ...[item("online")].filter((i) => i?.question === q)] as Item[];
/** Whatever a press changes has to be on the screen. Something too tall to fit starts at the top. */
const show = (selector: string) => { const e = document.querySelector(selector); e?.scrollIntoView({ block: e.getBoundingClientRect().height > innerHeight - 134 ? "start" : "nearest", behavior: "instant" }); };

/** Every screen ends with the thinking behind it, so the example never has to stand on its own. */
const did = (text: string) => el("p", { class: "did" }, el("b", {}, "What I did: "), text);
const asked = (who: string) => el("p", { class: "asked" }, el("span", {}, who), " ", el("q", {}, ASKED));
/** How far to trust it, where it stops and who to ask. The same three on the new page and on the menu. */
/** The same three pictures wherever something says how far to trust it, where it stops and who to ask. */
const FACT_MINIS = ["M16 3L27 7v8c0 7-5 11-11 14C10 26 5 22 5 15V7ZM11 15.5l4 4 6-7", "M11 3h10l8 8v10l-8 8H11l-8-8V11ZM10 16h12", "M16 4a6 6 0 1 0 .01 0M4 29c0-7 5-10 12-10s12 3 12 10"];
/** And one for each question people ask: a chart, the sign for "not the same", and a signpost. */
const ASK_MINIS: Record<string, string> = { working: "M5 28V18M12.3 28V8M19.7 28V14M27 28V5", difference: "M5 12h22M5 21h22M21 5L11 28", next: "M10 29V4M10 6h13l5 5-5 5H10" };
const facts = (i: Item) => [["Can I trust it?", i.trust], ["Where does it stop?", i.limit], ["Who do I ask?", `${i.who}.`]] as const;
const drawFact = ([k, v]: readonly [string, string], n: number) => el("div", {}, el("dt", {}, mini(FACT_MINIS[n]!), k), " ", el("dd", {}, v));
const drawFacts = (i: Item) => el("dl", { class: "more" }, ...facts(i).map(drawFact));
/** Only who to ask, for a question nothing on the menu covers. */
const drawWho = (i: Item) => el("dl", { class: "more" }, drawFact(facts(i)[2], 2));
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
  flow.keep();
  show(".after");
  flow.say(`${under(id).map((i) => i.name).join(" and ")}. ${helps().join(" ")}`);
}
/** Picking a question the leader didn't ask is allowed, and says so here and on the page it makes. */
const offTopic = () => state.question !== ASKED_UNDER;
/** Both files under the leader's kind of question are about it. Only one answers it, which is what the pile said too. */
const helps = () => (offTopic() ? ["These two help with that, not with the coupon."] : ["Both are about whether something made a difference.", `Only the ${listed(ANSWER)!.name.toLowerCase()} answers this question.`]);
const drawSort = (): Kid[] => [
  ...title("Start with what people ask.", ""),
  asked("Same leader:"),
  el("p", { class: "sub" }, "Which kind of question is that?"),
  el("div", { class: "asking" },
    el("div", { class: "tries", role: "group", "aria-label": "The question" }, ...QUESTIONS.map((q) => el("button", { type: "button", id: `q-${q.id}`, "aria-pressed": String(state.question === q.id), onclick: () => sortBy(q.id) }, mini(ASK_MINIS[q.id]!), q.ask))),
    state.question && el("div", { class: "after reply" }, el("p", { class: "big" }, helps()[0]!), " ", helps()[1] && el("p", {}, helps()[1]!), el("ul", { class: "sorted" }, ...under(state.question).map((i) => el("li", {}, el("s", {}, i.file), " ", el("strong", {}, i.name)))))),
  did(DID.sort),
];

/* ---------- 3. the page that answers it ---------- */
const drawPage = (): Kid[] => [
  ...title(question(state.question)!.ask, "This is your new page. Press one to see if you can rely on it."),
  offTopic() && el("p", { class: "off" }, el("b", {}, "Neither covers the coupon."), " Go back to pick again."),
  el("ul", { class: "claims rows parts" }, ...under(state.question).map((u) => {
    const i = item(u.id)!;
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
  const about = facts(item(id)!).flat(), { says, source, note } = coupon(state.kept);
  flow.say((id === ANSWER ? [says, note, `The file says: “${source.line}”`, `${source.by}, ${source.date}.`, source.note, ...about, ...changed().map(([when, name, count]) => `${when}: ${name}. ${count}`)] : [...verdict(), ...about]).join(" "));
}
/** What the wrong thing on the menu tells you, and where to look instead. */
function verdict(): [string, string] {
  const i = item(state.found)!;
  return [`${i.name}: ${i.tells}`, i.id === "online" ? "New on the menu. It isn't about the coupon." : i.question === item(ANSWER)!.question ? "Right question. This one isn't about the coupon." : "Not about the coupon. Try another question."];
}
/** The same answer on the first screen and on this one: what it was called, and what it took to find. Only what this visitor did. */
function changed(): [string, string, string][] {
  // Somebody who believed the new file isn't looking at the file they hunted for.
  if (coupon(state.kept).swapped) return [];
  const i = listed(ANSWER)!, tries = state.opened.size;
  const hunt = !tries ? `One of ${ITEMS.length} files.` : !state.opened.has(ANSWER) ? "You didn't find it." : tries > 1 ? `${tries} files opened.` : "You got lucky.";
  return [["Before", i.file, hunt], ["Now", i.name, `Under its question. ${state.presses === 1 ? "1 press" : `${state.presses} presses`}.`]];
}
const drawFound = (): Kid[] => {
  const { item: i, says, source, note } = coupon(state.kept), was = changed();
  return [
    el("p", { class: "big" }, says),
    note && el("p", { class: "disagreed" }, note),
    el("figure", { class: "source" }, el("blockquote", {}, el("q", {}, source.line)), el("figcaption", {}, `${source.by}, ${source.date}. ${source.note}`)),
    drawFacts(i),
    was.length > 0 && el("dl", { class: "changed" }, ...was.map(([when, name, count], n) => el("div", {}, el("dt", {}, `${when}:`), " ", el("dd", {}, el(n ? "strong" : "s", {}, name), " ", el("span", {}, count))))),
  ];
};
function save() {
  const url = URL.createObjectURL(new Blob([asText(state.kept)], { type: "application/json" }));
  el("a", { href: url, download: MORE.machine.file }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flow.say("Saved.");
}
/** Folded away, because most people came for the menu. It stays open while the menu above it changes. */
function drawMachine(): HTMLElement {
  const m = MORE.machine, box: HTMLDetailsElement = el("details", { class: "machine", open: state.machine, ontoggle: () => { if (box.open !== state.machine) { state.machine = box.open; if (box.open) show(".machine"); } } },
    el("summary", { id: "machine", class: "go" }, el("strong", {}, m.label)),
    el("div", {}, el("p", {}, m.about), el("pre", { tabindex: "0", role: "region", "aria-label": "The menu as data" }, asText(state.kept)), el("button", { type: "button", id: "save", class: "back", onclick: save }, m.save)));
  return box;
}
const drawMenu = (): Kid[] => [
  ...title("Now anyone can find it.", ""),
  asked("Same leader:"),
  el("div", { class: "menu" }, ...QUESTIONS.map((q) => el("section", {}, el("h2", {}, mini(ASK_MINIS[q.id]!), q.ask), el("ul", {}, ...menuUnder(q.id).map((i) => el("li", {}, el("button", { type: "button", id: `m-${i.id}`, "aria-pressed": String(state.found === i.id), onclick: () => find(i.id) }, el("strong", {}, i.name), i.file === FILE.name ? el("em", { class: "status s-new" }, "New") : i.status !== "In use" && status(i)))))))),
  state.found && el("div", { class: `stop reply${state.found === ANSWER ? (coupon(state.kept).swapped ? " none" : " good") : state.found === "online" ? "" : " none"}` }, ...(state.found === ANSWER ? drawFound() : [el("p", { class: "big" }, verdict()[0]), el("p", {}, verdict()[1]), drawFacts(item(state.found)!)])),
  // The end, so it waits for the answer.
  state.found === ANSWER && el("details", { class: "to-do" }, el("summary", { id: "gap-s" }, "What's still missing"), el("p", { class: "still" }, GAP), el("p", { class: "still" }, el("b", {}, "What I'd do next: "), NEXT)),
  did(DID.menu),
  el("section", { class: "extra", "aria-labelledby": "extra-h" }, el("h2", { id: "extra-h" }, MORE.title),
    el("ul", {}, ...MORE.links.map((l) => el("li", {}, el("a", { id: `to-${l.id}`, class: "go", href: `#${l.id}`, onclick: (e) => { e.preventDefault(); flow.open(l.id); } }, el("strong", {}, l.label)))), el("li", {}, drawMachine()))),
  state.found === ANSWER && onward(),
];

/* ---------- off the menu: ask your own question ---------- */
/** The way back to the menu. Somebody who came straight here hasn't picked a question, so the leader's is picked for them. */
function toMenu() { if (!state.question) { state.question = ASKED_UNDER; state.skipped = true; } flow.open("menu"); }
const box = el("input", { id: "q", type: "text", autocomplete: "off", maxlength: 200, placeholder: "Or type your own" });
function askIt(q: string) {
  state.asked = q; box.value = q;
  flow.redraw(); flow.keep(); show(".reply");
  if (q) { const r = reply(q, state.kept); flow.say([r.headline, r.detail, ...(r.item ? (r.kind === "gap" ? facts(r.item)[2] : facts(r.item).flat()) : [])].filter(Boolean).join(" ")); }
}
const drawReply = (r: Reply) => el("div", { class: `reply${r.kind === "gap" || r.kind === "no match" ? " none" : r.kind === "answer" ? (coupon(state.kept).swapped ? " none" : " good") : ""}` }, el("p", { class: "big" }, r.headline), r.detail && el("p", {}, r.detail),
  // With a gap, what is nearest is named in the sentence. Its trust label would read as if it answered, so only who to ask is shown.
  r.item && (r.kind === "gap" ? drawWho(r.item) : drawFacts(r.item)));
const drawAsk = (): Kid[] => [
  ...title("Ask it your own question.", "Same team, same menu."),
  el("div", { class: "asking" },
    el("div", {}, el("div", { class: "tries", role: "group", "aria-label": "Questions to try" }, ...TRY.map((t, i) => el("button", { type: "button", id: `t-${i}`, "aria-pressed": String(state.asked === t), onclick: () => askIt(t) }, t))),
      el("form", { onsubmit: (e) => { e.preventDefault(); askIt(box.value.trim()); } }, el("label", { for: "q", class: "sr" }, "Your question"), box, el("button", { type: "submit", id: "ask-btn" }, "Ask"))),
    state.asked && drawReply(reply(state.asked, state.kept))),
  did(DID.ask),
];

/* ---------- off the menu: a new file arrives ---------- */
function keepFact(id: FactId, keep: boolean) {
  state.kept = { ...state.kept, [id]: keep };
  // It may have just left the menu.
  if (state.found === "online" && !item("online")) state.found = "";
  flow.redraw(); flow.keep(); show(decided(state.kept) ? ".again" : `#fact-${id}`);
  flow.say([keep ? fact(id).kept : fact(id).left, decided(state.kept) && `${GAP_QUESTION} ${reply(GAP_QUESTION, state.kept).headline}`].filter(Boolean).join(" "));
}
const drawArrived = (): Kid[] => {
  const k = state.kept, now = arrived(k);
  return [
    ...title("A new file arrived.", "What do you believe?"),
    el("div", { class: "arrival" }, el("p", { class: "from" }, el("strong", {}, FILE.name), " ", el("span", {}, `${FILE.from}, ${FILE.date}.`), " ", el("span", {}, "Made up for this demo.")),
      el("ul", {}, ...FACTS.map((f) => { const said = k[f.id]; return el("li", { id: `fact-${f.id}` },
        el("q", { class: "big", id: `line-${f.id}` }, f.line), el("p", { class: "behind" }, el("span", {}, "What's behind it?"), " ", f.behind),
        f.against && el("p", { class: "against" }, el("b", {}, "But the menu says:"), " ", el("q", {}, f.against)),
        el("div", { class: "decide", role: "group", "aria-labelledby": `line-${f.id}` }, ...([[true, f.keep], [false, f.leave]] as const).map(([v, label]) => el("button", { type: "button", id: `${v ? "keep" : "drop"}-${f.id}`, "aria-pressed": String(said === v), onclick: () => keepFact(f.id, v) }, label))),
        said !== undefined && el("p", { class: `judged ${said === f.sound ? "ok" : "off"}` }, said ? f.kept : f.left)); }))),
    decided(k) && el("div", { class: "again" }, el("h2", {}, "Now ask again: ", el("q", {}, GAP_QUESTION)),
      el("dl", { class: "changed" }, ...([["Before", reply(GAP_QUESTION).headline], ["Now", reply(GAP_QUESTION, k).headline]] as const).map(([when, says]) => el("div", {}, el("dt", {}, `${when}:`), " ", el("dd", {}, el("strong", {}, says))))),
      now && drawFacts(now)),
    did(DID.arrived),
  ];
};

/* ---------- the path ---------- */
function restart() { Object.assign(state, { opened: new Set(), skipped: false, file: "", question: "", part: "", found: "", presses: 0, asked: "", kept: {}, machine: false }); box.value = ""; flow.go(0); }
const flow = createFlow(document.getElementById("app")!, {
  product: "Capability Atlas",
  about: "A demo by Jesse Liebman. It turns a pile of files into a menu people can use.",
  note: "A problem I've seen. The files are made up.",
  built: `${PORTFOLIO}case-studies/capability-atlas/`,
  allowed: () => (state.question ? 3 : state.opened.size || state.skipped ? 1 : 0),
  // A question somebody typed stays out of the address. One of the ready ones goes in by its number.
  picked: (id) => (id === "ask" ? (TRY.some((t) => t === state.asked) ? String(TRY.findIndex((t) => t === state.asked) + 1) : "") : id === "new-file" ? toAddress(state.kept) : `${state.question}${id === "menu" && state.question && decided(state.kept) ? `+${toAddress(state.kept)}` : ""}`),
  // A copied link brings its question with it. Going back never undoes one that was changed since.
  restore: (picked, id) => {
    const [first = "", file = ""] = picked.split("+");
    if (!Object.keys(state.kept).length) state.kept = fromAddress(id === "new-file" ? first : file);
    if (id === "ask") { if (!state.asked) box.value = state.asked = TRY[Number(first) - 1] ?? ""; return; }
    if (id === "new-file") return;
    if (!state.opened.size) state.skipped = true;
    if (!state.question) state.question = question(first)?.id ?? "";
  },
  side: [
    { id: "ask", label: "Ask your own", draw: drawAsk, back: toMenu, next: () => (!state.asked ? "Press a question." : arrived(state.kept) ? { label: "See the menu", go: toMenu } : { label: "See a new file", go: () => flow.open("new-file") }) },
    { id: "new-file", label: "New file", draw: drawArrived, back: toMenu, next: () => (decided(state.kept) ? { label: "See the menu", go: toMenu } : "Decide on both.") },
  ],
  steps: [
    { id: "files", label: "Pile", draw: drawFiles, next: () => (state.opened.size || state.skipped ? { label: "Sort the pile" } : "Open a file.") },
    { id: "sort", label: "Question", draw: drawSort, next: () => (state.question ? { label: "See the new page" } : "Pick one.") },
    { id: "page", label: "Answer", draw: drawPage, next: () => ({ label: "See the whole menu" }) },
    { id: "menu", label: "Menu", draw: drawMenu, next: () => (state.found === ANSWER ? { again: restart, label: "Start over" } : "Find the answer.") },
  ],
});
// Addresses from before there was one version. The same things, under their new names.
if (/^#new-(?!file\b)/.test(location.hash)) history.replaceState(null, "", "#new-file");
flow.start();
