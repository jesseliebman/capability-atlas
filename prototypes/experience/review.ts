import { el } from "../../src/ui/dom";
import { APPROVER, compare, decide, dropped, historyRecord, inForce, linesOf, may, PREPARED, PROPOSER, ROLES, start, trail, undo, type Choice, type Compared, type Entry, type Outcome, type StopId } from "./authoring";
import { lineById } from "./corpus";
import { claimAgainst, DOCUMENTS, EMAIL, NOTES, SAME_QUESTIONS, type Proposal } from "./documents";
import { drawReply, fold, save, show } from "./drawing";
import { title, type createFlow, type Kid, type Step } from "./flow";

/**
 * The second path: a document arrives, somebody decides what to believe, and the same questions are asked again.
 * What is decided here stays on these five screens, and a reload clears it. The rules are in authoring.ts.
 */
type Flow = ReturnType<typeof createFlow>;
const DONE: Record<Outcome, string> = { approved: "Approved", edited: "Approved with a change", rejected: "Rejected", replaced: "Replaced the old one", "kept both": "Kept both" };
const KEPT = "Kept the old one";
const NOT_IN = "The new email covers this, but that fact isn't approved.";

export function reviewSteps(flow: () => Flow): Step[] {
  let s = start();
  /** The one form that is open, and what was typed in it. */
  let form: { id: string; do: "edit" | "reject"; text: string; reason: string; error: string } | null = null;
  /** The fact being checked. One at a time: the first one waiting, unless somebody opened another. */
  let current = "";
  let asked = "";
  const proposal = (id: string) => s.proposals.find((p) => p.id === id)!;
  const focus = (id: string) => document.getElementById(id)?.focus({ preventScroll: true });
  /** Draws the change, says it aloud, and leaves the keyboard on something useful. */
  const after = (id: string, said: string, to: string) => { flow().redraw(); show(`#card-${id}`); focus(to); flow().say(said); };
  const warning = (p: Proposal, text: string) => { const d = dropped(text, linesOf(p)); return d.length ? `Look again. The line says “${d.join("”, “")}”. This fact doesn't.` : ""; };

  function take(id: string, c: Choice) {
    const r = decide(s, id, c);
    if (!r.ok) {
      if (form) { form.error = r.reason; after(id, r.reason, c.do === "edit" && !/reason/.test(r.reason) ? "form-text" : "form-reason"); } else flow().say(r.reason);
      return;
    }
    s = r.value; form = null; current = "";
    const d = s.decided[id]!;
    const p = proposal(id);
    after(id, [p.against && d.outcome === "rejected" ? `${KEPT}: ${claimAgainst(p).text}` : `${DONE[d.outcome]}: ${d.text}`, d.outcome === "rejected" ? "" : warning(p, d.text)].filter(Boolean).join(" "), `undo-${id}`);
  }
  function takeBack(id: string) {
    const r = undo(s, id);
    if (!r.ok) return;
    s = r.value; form = null; current = id;
    after(id, "Undone. This fact is waiting again, and no answer uses it.", proposal(id).against ? `replace-${id}` : may(s, id, "approve").allowed ? `approve-${id}` : `reject-${id}`);
  }
  const openForm = (id: string, how: "edit" | "reject") => { form = { id, do: how, text: proposal(id).text, reason: "", error: "" }; flow().redraw(); show(`#card-${id}`); focus(how === "edit" ? "form-text" : "form-reason"); };
  const button = (id: string, text: string, go: () => void, off = false, by?: string) => el("button", { type: "button", id, disabled: off, "aria-describedby": by, onclick: go }, text);

  function drawForm(p: Proposal): HTMLElement {
    const f = form!, wrong = f.error ? { "aria-invalid": "true", "aria-describedby": "form-error" } : {}, onText = /fact/i.test(f.error);
    const text = el("textarea", { id: "form-text", rows: 3, maxlength: 200, ...(onText ? wrong : {}), oninput: () => { f.text = text.value; } });
    text.value = f.text;
    const reason = el("input", { id: "form-reason", type: "text", autocomplete: "off", maxlength: 200, value: f.reason, ...(onText ? {} : wrong), oninput: () => { f.reason = reason.value; } });
    return el("form", { class: "deciding", novalidate: "", onsubmit: (e) => { e.preventDefault(); take(p.id, f.do === "edit" ? { do: "edit", text: f.text, reason: f.reason } : { do: "reject", reason: f.reason }); } },
      f.do === "edit" && el("label", { for: "form-text" }, "The fact"), f.do === "edit" && text,
      el("label", { for: "form-reason" }, "Why? 10 letters or more."), reason,
      f.error && el("p", { id: "form-error", class: "error" }, f.error),
      el("div", { class: "acts" }, el("button", { type: "submit", id: "form-ok", class: "yes" }, f.do === "edit" ? "Approve this change" : p.against ? "Keep the old one" : "Reject it"), button("form-no", "Cancel", () => { const to = `${f.do}-${p.id}`; form = null; after(p.id, "Cancelled. Nothing changed.", to); })));
  }
  function drawDecided(p: Proposal): Kid[] {
    const d = s.decided[p.id]!, warn = d.outcome === "rejected" ? "" : warning(p, d.text);
    return [
      el("div", { class: "outcome" }, el("p", { class: `state ${d.outcome === "rejected" ? "off" : "on"}` }, p.against && d.outcome === "rejected" ? KEPT : DONE[d.outcome]), button(`undo-${p.id}`, "Undo", () => takeBack(p.id))),
      d.reason && el("p", {}, `Why: ${d.reason}`), warn && el("p", { class: "warn" }, warn),
    ];
  }
  const drawLine = (p: Proposal) => { const l = linesOf(p); return l.length ? el("div", {}, el("h3", {}, "The email says"), el("ul", { class: "lines" }, ...l.map((x) => el("li", {}, el("q", {}, x.text))))) : el("div", {}, el("h3", {}, "The email says"), el("p", { class: "warn", id: `why-${p.id}` }, "Nothing about this, so it can't be approved.")); };
  const factText = (p: Proposal) => { const d = s.decided[p.id]; return [el("p", { class: "fact" }, d?.text ?? p.text), d?.outcome === "edited" ? el("p", { class: "aside" }, `It was: ${p.text}`) : null]; };

  function drawCard(p: Proposal, n: number): HTMLElement {
    const ok = may(s, p.id, "approve").allowed, why = ok ? undefined : `why-${p.id}`;
    const d = s.decided[p.id], open = p.id === (current || facts().find((x) => !s.decided[x.id])?.id);
    // A fact that's waiting its turn is one line to press.
    if (!d && !open) return el("section", { class: "card waiting", id: `card-${p.id}`, "aria-labelledby": `h-${p.id}` }, el("h2", { id: `h-${p.id}` }, `Fact ${n}`), el("button", { type: "button", id: `open-${p.id}`, class: "cl", "aria-expanded": "false", onclick: () => { current = p.id; form = null; flow().redraw(); show(`#card-${p.id}`); focus(`reject-${p.id}`); } }, p.text));
    return el("section", { class: "card", id: `card-${p.id}`, "aria-labelledby": `h-${p.id}` },
      el("div", { class: "pair" }, el("div", {}, el("h2", { id: `h-${p.id}` }, `Fact ${n}`), ...factText(p)), !d && drawLine(p)),
      ...(s.decided[p.id] ? drawDecided(p) : form?.id === p.id ? [drawForm(p)] : [el("div", { class: "acts" }, button(`approve-${p.id}`, "Approve", () => take(p.id, { do: "approve" }), !ok, why), button(`edit-${p.id}`, "Edit", () => openForm(p.id, "edit"), !ok, why), button(`reject-${p.id}`, "Reject", () => openForm(p.id, "reject")))]));
  }

  const facts = () => s.proposals.filter((p) => !p.against), conflict = () => s.proposals.find((p) => p.against)!;
  const drawDocument = (d: typeof EMAIL, from: string) => el("section", { class: "letter", "aria-labelledby": `doc-${d.id}` }, el("h2", { id: `doc-${d.id}` }, d.title), el("small", {}, from), ...d.lines.map((l) => el("p", {}, l.text)));

  const drawArrive = (): Kid[] => [
    ...title("A new document arrived.", "It might fill a gap: return windows."),
    drawDocument(EMAIL, "November 30, 2026"),
    fold("made", "What's made up",
          el("p", {}, `The facts on the next screen were ${PREPARED[0]!.toLowerCase()}${PREPARED.slice(1)}`), el("p", {}, `${PROPOSER.name} proposed them. You decide, as ${APPROVER.name}. ${ROLES}`), el("p", {}, "What you decide only counts on these five screens. A reload clears it.")),
  ];
  const drawReview = (): Kid[] => [
    ...title("Is each fact right?", "Nothing counts until you approve it."), el("p", { class: "aside" }, PREPARED),
    ...facts().map((p, i) => drawCard(p, i + 1)),
  ];
  const drawSettle = (): Kid[] => {
    const p = conflict(), old = claimAgainst(p), was = lineById.get(old.cites[0]!)!, differs = p.differs!, open = !s.decided[p.id] && form?.id !== p.id;
    return [
      ...title("Two documents disagree.", differs.on),
      el("section", { class: "card", id: `card-${p.id}`, "aria-label": "The two facts" },
        el("div", { class: "pair sides" },
          el("div", {}, el("h2", {}, "On file now"), el("p", { class: "fact" }, differs.old), el("small", {}, `${was.source.title}, August 2026`), open && button(`reject-${p.id}`, "Keep the old one", () => openForm(p.id, "reject"))),
          el("div", {}, el("h2", {}, "Newer"), el("p", { class: "fact" }, differs.new), el("small", {}, `${NOTES.title}, November 2026`), open && button(`replace-${p.id}`, "Replace the old one", () => take(p.id, { do: "replace" })))),
        ...(s.decided[p.id] ? drawDecided(p) : form?.id === p.id ? [drawForm(p)] : [el("div", { class: "acts" }, button(`both-${p.id}`, "Not sure? Keep both", () => take(p.id, { do: "both" })))]),
        fold("both-lines", "Read both lines", el("ul", { class: "lines" }, el("li", {}, el("q", {}, was.text), el("small", {}, was.source.title)), ...linesOf(p).map((l) => el("li", {}, el("q", {}, l.text), el("small", {}, NOTES.title)))))),
    ];
  };

  /* ---------- the same questions, before and after ---------- */
  const time = (at: string) => `${at.slice(11, 16)} on December 1`;
  const box = el("input", { id: "again-q", type: "text", autocomplete: "off", placeholder: "Or type your own" });
  const askAgain = (q: string) => { asked = q; box.value = q; flow().redraw(); show(".after"); if (q) { const c = compare(s, q); flow().say(`${c.change}. ${c.after.spoken}`); } };
  /** The answer and its line are right above this, so it only says who, unless the fact isn't the answer shown. */
  const because = (c: Compared): Kid[] => {
    const p = trail(s, c.question)?.proposal, others = c.because.filter((f) => c.after.lead?.id !== f.proposal.id).map(({ decided: d }) => el("p", {}, `You ${SAID[d.outcome]} “${d.text}”, as ${d.who}.`));
    // "Nobody wrote that down" is about what has been checked. When the new email covers it, the page has to say so.
    const waiting = p && !c.after.lead ? [el("p", {}, NOT_IN)] : [];
    const warns = c.because.map(({ proposal: x, decided: d }) => warning(x, d.text)).filter(Boolean).map((w) => el("p", { class: "warn" }, w)), all = [...waiting, ...others, ...warns];
    return all.length ? [el("div", { class: "because" }, ...all)] : [];
  };
  /** From a line in a document to an answer, and where it stopped if it did. */
  function drawTrail(c: Compared): HTMLElement | false {
    const t = trail(s, c.question);
    if (!t) return false;
    const { proposal: p, decided: d } = t, kept = p?.against && d?.outcome === "rejected";
    const says: Record<StopId, [string, string]> = {
      line: ["A document covers it", p ? DOCUMENTS.find((x) => x.id === p.doc)!.title : "No document does."],
      fact: ["Somebody proposes the fact", !p ? "Nothing to propose." : d?.outcome === "edited" ? `${PROPOSER.name} wrote: “${p.text}”` : `${PROPOSER.name} did.`],
      decision: ["Somebody else decides", !p ? "Nothing to decide." : !d ? "Nobody has yet." : kept ? `You kept the old one, as ${d.who}.` : `You ${DID_IT[d.outcome]}, as ${d.who}.`],
      answer: ["The answer uses it", !p || !d || d.outcome === "rejected" ? "Not this one." : d.outcome === "kept both" ? "Beside the old one." : "Yes."],
    };
    const word = { done: "Done", stopped: "Stopped", waiting: "Not reached" };
    return el("section", { class: "trail", "aria-labelledby": "trail-h" }, el("h2", { id: "trail-h" }, "How a fact gets in"),
      el("ol", {}, ...t.stops.map((x) => el("li", { class: x.state }, el("strong", {}, el("span", { class: "sr" }, `${word[x.state]}: `), says[x.id][0]), " ", el("span", {}, says[x.id][1])))));
  }
  const drawCompared = (c: Compared): HTMLElement => el("div", { class: "compared" },
    el("section", { class: "before", "aria-labelledby": "before-h" }, el("h2", { id: "before-h" }, "Before"), el("p", {}, c.because.length ? c.before.headline : "The same.")),
    el("section", { class: "after", "aria-labelledby": "after-h" }, el("h2", { id: "after-h" }, `After: ${c.change.toLowerCase()}`), drawReply(c.after, { k: c.k, id: "near-after", folded: true, more: because(c) })), drawTrail(c));
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const drawAgain = (): Kid[] => {
    const all = SAME_QUESTIONS.map((q) => compare(s, q)), changed = all.filter((c) => c.because.length && c.change !== "New lines to check").length, closed = all.filter((c) => c.change === "Gap closed").length, open = all.filter((c) => c.after.kind === "known gap").length;
    return [
      ...title("Ask the same questions.", changed ? `${count(changed, "answer", "answers")} changed. ${count(closed, "gap", "gaps")} closed, ${open} still open.` : `No answer changed. ${inForce(s).length ? "" : "No new fact is approved. "}${count(open, "gap is", "gaps are")} still open.`),
      el("div", { class: "asking" },
        el("div", {}, el("div", { class: "tries", role: "group", "aria-label": "The same questions" }, ...all.map((c, i) => el("button", { type: "button", id: `a-${i}`, "aria-pressed": String(asked === c.question), onclick: () => askAgain(c.question) }, c.question, " ", el("small", {}, c.change)))),
          el("form", { onsubmit: (e) => { e.preventDefault(); askAgain(box.value.trim()); } }, el("label", { for: "again-q", class: "sr" }, "Your question"), box, el("button", { type: "submit", id: "again-ask" }, "Ask"))),
        asked ? drawCompared(compare(s, asked)) : el("p", {}, "Press a question to see it before and after.")),
    ];
  };

  /* ---------- the record ---------- */
  const SAID: Record<Entry["did"], string> = { proposed: "proposed", approved: "approved", edited: "changed and approved", rejected: "rejected", replaced: "replaced an old fact with", "kept both": "kept both, and added", undone: "took back a decision on" };
  const DID_IT: Record<Outcome, string> = { approved: "approved this", edited: "changed and approved this", rejected: "rejected this", replaced: "replaced the old fact", "kept both": "kept both" };
  const settled = (p: Proposal) => { const d = s.decided[p.id]; return !d ? "Not decided" : p.against && d.outcome === "rejected" ? KEPT : DONE[d.outcome]; };
  /** Where each fact stands now. How it got there, with every line, is folded under it. */
  const drawRecord = (): Kid[] => [
    ...title("What you decided.", "Every step is kept, even what you undid."),
    el("ul", { class: "standing" }, ...s.proposals.map((p) => el("li", {}, el("small", {}, settled(p)), el("p", {}, s.decided[p.id]?.text ?? p.text)))),
    fold("steps", `See all ${s.history.length} steps`, el("p", { class: "aside" }, `${PREPARED} ${ROLES}`), el("ol", { class: "history" }, ...s.history.map((h) => el("li", {}, el("small", {}, time(h.at)), el("p", {}, el("strong", {}, `${h.who} ${SAID[h.did]}`), ` “${h.text}”`),
      h.was && el("p", {}, h.did === "edited" ? `It was: “${h.was}”` : h.did === "replaced" ? `Replaced: “${h.was}”` : `Still on file: “${h.was}”`), h.reason && el("p", {}, `Why: ${h.reason}`),
      el("p", { class: "from" }, h.line ? `${h.from}: “${h.line}”` : `${h.from}: no line says this.`))))),
    el("div", { class: "saves" }, el("button", { type: "button", id: "save-record", onclick: () => { save("pillow-fort-decisions.json", "application/json", JSON.stringify(historyRecord(s, SAME_QUESTIONS), null, 1)); flow().say("Saved pillow-fort-decisions.json to your downloads."); } }, "Download the record")),
  ];

  return [
    { id: "new-document", label: "Email", draw: drawArrive, back: () => flow().open("ask"), next: () => ({ label: "Check the facts" }) },
    { id: "new-facts", label: "Facts", draw: drawReview, next: () => ({ label: "Open the next document" }) },
    { id: "new-conflict", label: "Conflict", draw: drawSettle, next: () => ({ label: "Ask again" }) },
    { id: "new-answers", label: "Answers", draw: drawAgain, next: () => ({ label: "See the record" }) },
    { id: "new-record", label: "Record", draw: drawRecord, next: () => ({ label: "All questions", again: () => flow().open("question") }) },
  ];
}
