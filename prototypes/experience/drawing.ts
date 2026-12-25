import { el } from "../../src/ui/dom";
import type { Near } from "./closest";
import type { Said } from "./corpus";
import type { Kid } from "./flow";
import { BASE, type Knowledge } from "./logic";
import { MAY_NOT, type Reply } from "./reply";

/** What both paths draw the same way: a reply, and the lines behind it. */

/** Whatever a press changes has to be on the screen. */
export const show = (selector: string) => {
  const e = document.querySelector(selector);
  // Something too tall to fit starts at the top, so its beginning is never the part that's cut off.
  e?.scrollIntoView({ block: e.getBoundingClientRect().height > innerHeight - 134 ? "start" : "nearest", behavior: "instant" });
};

/** Something most people can skip, one press away. It stays open when the screen is drawn again. */
export const fold = (id: string, summary: string, ...kids: Kid[]) => el("details", { class: "fold", open: !!document.querySelector<HTMLDetailsElement>(`details:has(> #${id})`)?.open }, el("summary", { id }, summary), ...kids);

/** One short sentence to a line, so nothing has to be read as a block. */
export const lines = (text: string) => text.split(/(?<=[.?]) (?=[A-Z$\d])/).flatMap((t, i) => [i ? " " : null, el("span", { class: "line" }, t)]);

export const quoteLines = (c: Said, k: Knowledge = BASE) => el("ul", { class: "lines" }, ...c.cites.map((id) => {
  const l = k.lines.get(id)!;
  return el("li", {}, el("q", {}, l.text), el("small", {}, `${l.source.title}, ${l.source.date.slice(0, 4)}`));
}), c.note ? el("li", { class: "conflict" }, "Two documents disagreed. ", c.note) : null, c.basis ? el("li", { class: "conflict" }, c.basis) : null);

/** Lines that may have nothing to do with the question. They look like a list of quotes, never like the answer. */
const nearLines = (near: Near[], id: string) => [
  el("h2", { id }, MAY_NOT),
  el("ul", { class: "lines near", "aria-labelledby": id }, ...near.map(({ line, source, replacedBy }) => el("li", {}, el("q", {}, line.text), el("small", {}, `${source.title}, ${source.date.slice(0, 4)}`), replacedBy ? el("p", { class: "replaced" }, `A newer document replaced this: “${replacedBy.text}”`) : null))),
];
/** `instead` is what to do with the question offered when nothing is related. Without it, that question and the sentence before it are left out. `more` goes under the reply, inside its box. */
export function drawReply(r: Reply, o: { k?: Knowledge; id?: string; instead?: (q: string) => void; more?: Kid[]; /** Folds the quotes away, where the answer has already been checked against them. */ folded?: boolean } = {}): HTMLElement {
  if (r.lead) return el("div", { class: "reply" }, el("p", { class: "big" }, ...lines(r.headline)), ...(r.lead.sides ?? []).map((t) => el("p", { class: "side" }, t)), o.folded ? fold("after-lines", "See who said it", quoteLines(r.lead, o.k)) : quoteLines(r.lead, o.k), ...(o.more ?? []));
  return el("div", { class: "reply none" }, el("p", { class: "big" }, r.headline),
    ...(r.near ? nearLines(r.near, o.id ?? "near-h") : (r.instead && !o.instead ? r.detail.slice(0, -1) : r.detail).map((t) => el("p", {}, t))),
    r.instead && o.instead ? el("button", { type: "button", id: "works", class: "link", onclick: () => o.instead!(r.instead!) }, r.instead) : null, ...(o.more ?? []));
}

/** Saves a file made in the browser. Nothing is sent. */
export const save = (name: string, type: string, text: string) => { const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); URL.revokeObjectURL(a.href); };
