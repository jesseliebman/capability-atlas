import { el } from "../../src/ui/dom";

/**
 * One screen at a time. The button that moves you on is always in the same corner, and there is only ever one.
 * The address says which step you are on and what you picked, so Back, a reload and a copied link all come back to the same place.
 */
export const PORTFOLIO = "https://jesseliebman.github.io/jesse-liebman-portfolio/";
export type Kid = Node | string | null | undefined | false;
export interface Next { label: string; go?: () => void }
/** The last step: where the story goes next, and a way to go round again that keeps what you did. */
export interface End { again: () => void }
export interface Step {
  id: string;
  label: string;
  draw: () => Kid[];
  /** The one button. A string instead means there is something to do first, and says what. */
  next: () => Next | End | string;
  /** Return true to handle Back inside the step. */
  back?: () => boolean;
}
/** `picked` goes in the address after the step, as in #answer/test. `restore` is given it back, and "" when there is none. */
export interface FlowOptions { picked: () => string; restore: (picked: string) => void; product: string; note: string; /** Whose demo this is and what it shows. Said once, on the first step, with a link to the case study. */ about: string; /** The case study, offered on the last step too. */ built: string; steps: Step[]; allowed: () => number }

export function createFlow(root: HTMLElement, o: FlowOptions) {
  let at = 0, seen = 0;
  const live = el("p", { class: "sr", role: "status" });
  const screen = el("main", { id: "main", tabindex: "-1" });
  const progress = el("ol", { class: "progress" });
  const count = el("p", { class: "count" });
  const hint = el("p", { class: "hint", id: "hint" });
  const back = el("button", { type: "button", id: "back", class: "back", onclick: () => { if (o.steps[at]!.back?.()) return redraw(); go(at - 1); } }, "Back");
  const next = el("button", { type: "button", id: "next", class: "next", onclick: () => { const n = o.steps[at]!.next(); if (typeof n === "string" || "again" in n) return; if (n.go) n.go(); else go(at + 1); } });

  const built = el("a", { id: "built", class: "next", href: o.built }, "How I built this");
  const again = el("button", { type: "button", id: "again", class: "back", onclick: () => { const n = o.steps[at]!.next(); if (typeof n !== "string" && "again" in n) n.again(); } }, "Try another");
  const about = el("p", { class: "about" }, o.about, " ", el("a", { id: "about", href: o.built }, "How I made it"));
  const bar = el("nav", { class: "bar", "aria-label": "Move between steps" }, count, back, hint, again, next, built);

  function redraw() {
    const step = o.steps[at]!, focus = document.activeElement?.id;
    screen.replaceChildren(el("section", { class: `screen s-${step.id}` }, el("div", { class: "in" }, ...step.draw())));
    refresh();
    if (focus && document.activeElement?.id !== focus) document.getElementById(focus)?.focus({ preventScroll: true });
  }
  /** Only the step names and the button, so typing in a box never redraws the box. */
  function refresh() {
    const reach = o.allowed(), n = o.steps[at]!.next();
    progress.replaceChildren(...o.steps.map((x, i) => el("li", {}, el("button", { type: "button", "aria-current": i === at ? "step" : undefined, disabled: i > Math.min(seen, reach), onclick: () => go(i) }, el("span", { class: "sr" }, `Step ${i + 1}: `), x.label))));
    count.textContent = `Step ${at + 1} of ${o.steps.length}: ${o.steps[at]!.label}`;
    back.hidden = at === 0;
    about.hidden = at !== 0;
    const end = typeof n !== "string" && "again" in n;
    built.hidden = again.hidden = !end;
    next.hidden = typeof n === "string" || end;
    hint.textContent = typeof n === "string" ? n : "";
    hint.hidden = typeof n !== "string";
    if (typeof n !== "string" && !("again" in n)) next.textContent = n.label;
  }
  function show(i: number, focus = true) {
    at = Math.max(0, Math.min(i, o.steps.length - 1, o.allowed()));
    seen = Math.max(seen, at);
    redraw();
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focus) screen.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    document.title = `${o.steps[at]!.label} · ${o.product}`;
  }
  const address = (i: number) => `#${o.steps[i]!.id}${i && o.picked() ? `/${o.picked()}` : ""}`;
  function go(i: number) {
    const to = Math.max(0, Math.min(i, o.steps.length - 1, o.allowed()));
    // Some preview frames refuse address changes. The steps still have to work there.
    if (address(to) !== (location.hash || address(0))) try { history.pushState(null, "", address(to)); } catch { /* only the browser's own Back is lost */ }
    show(to);
  }
  /** Shows what the address asks for. If it can't, the address is put right to match what is shown. */
  function fromAddress(focus: boolean) {
    // Addresses that start with #/ belong to the first version. index.html sends them there.
    if (location.hash.startsWith("#/")) return;
    const [id, picked = ""] = location.hash.slice(1).split("/"), i = Math.max(0, o.steps.findIndex((x) => x.id === id));
    if (i) o.restore(picked);
    show(i, focus);
    if (location.hash && location.hash !== address(at)) try { history.replaceState(null, "", address(at)); } catch { /* as above */ }
  }
  window.addEventListener("popstate", () => fromAddress(true));

  root.append(
    el("header", { class: "top" }, el("p", { class: "brand" }, o.product), el("a", { href: PORTFOLIO }, "← Jesse's site"), el("p", { class: "made-up" }, o.note), about),
    el("nav", { class: "path", "aria-label": "Steps" }, progress),
    screen,
    bar,
    live);
  document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); screen.focus(); });
  return {
    go, redraw, refresh,
    start: () => fromAddress(false),
    say: (t: string) => { live.textContent = t; },
  };
}

/** Every screen has one headline, and it takes focus when the screen changes. */
export const title = (text: string, sub?: string): Kid[] => [el("h1", { tabindex: "-1" }, text), sub ? el("p", { class: "sub" }, sub) : null];

/** The end of the demo is never a dead end: the other two apps by the question each answers, then the way home. */
export const OTHERS = [
  ["qf", "Which channels bring customers who stick around?", "QueryForge", "https://jesseliebman.github.io/queryforge/"],
  ["pf", "Why do people quit early?", "ProductFoundry", "https://jesseliebman.github.io/productfoundry-ai/"],
] as const;
export const onward = (): HTMLElement => el("section", { class: "onward", "aria-labelledby": "onward-h" }, el("h2", { id: "onward-h" }, "Try another app"),
  el("ul", {}, ...OTHERS.map(([c, ask, name, href]) => el("li", {}, el("a", { class: `go ${c}`, href }, el("strong", {}, ask), el("span", {}, name))))),
  el("p", {}, el("a", { id: "home", href: PORTFOLIO }, "Back to Jesse's site")));
