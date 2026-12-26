import { el } from "./dom";

/**
 * One screen at a time. The button that moves you on is always in the same corner, and there is only ever one.
 * The address says which step you are on and what you picked, so Back, a reload and a copied link all come back to the same place.
 */
export const PORTFOLIO = "https://jesseliebman.github.io/jesse-liebman-portfolio/";
export type Kid = Node | string | null | undefined | false;
export interface Next { label: string; go?: () => void }
/** The last step: where the story goes next, and a way to go round again that keeps what you did. */
export interface End { again: () => void; /** "Try another" unless this says something else. */ label?: string }
export interface Step {
  id: string;
  label: string;
  draw: () => Kid[];
  /** The one button. A string instead means there is something to do first, and says what. */
  next: () => Next | End | string;
  /** Where Back goes, when it isn't the step before. */
  back?: () => void;
}
/** `picked` goes in the address after the step's name, as in #sort/next. `restore` is given it back, and "" when there is none. */
export interface FlowOptions { picked: (id: string) => string; restore: (picked: string, id: string) => void; product: string; note: string; /** Whose demo this is and what it shows. Said once, under the first step, with a link to the case study. The top of the page only has room for the name, one line and the steps. */ about: string; /** The case study, offered on the last step too. */ built: string; steps: Step[]; allowed: () => number; /** Screens off the main path, reached from its end or by their address. Each opens on its own, and the main steps stay at the top as the way back. */ side: Step[] }

export function createFlow(root: HTMLElement, o: FlowOptions) {
  let at = 0, steps = o.steps;
  /** How far somebody has got on the main path. */
  let seen = 0;
  const main = () => steps === o.steps;
  const reachable = () => (main() ? o.allowed() : steps.length - 1);
  const live = el("p", { class: "sr", role: "status" });
  const screen = el("main", { id: "main", tabindex: "-1" });
  const progress = el("ol", { class: "progress" });
  const count = el("p", { class: "count" });
  const hint = el("p", { class: "hint", id: "hint" });
  const back = el("button", { type: "button", id: "back", class: "back", onclick: () => { const out = steps[at]!.back; if (out) out(); else go(at - 1); } }, "Back");
  const next = el("button", { type: "button", id: "next", class: "next", onclick: () => { const n = steps[at]!.next(); if (typeof n === "string" || "again" in n) return; if (n.go) n.go(); else go(at + 1); } });

  const built = el("a", { id: "built", class: "next", href: o.built }, "How I built this");
  const again = el("button", { type: "button", id: "again", class: "back", onclick: () => { const n = steps[at]!.next(); if (typeof n !== "string" && "again" in n) n.again(); } }, "Try another");
  const about = el("footer", { class: "about" }, o.about, " ", el("a", { id: "about", href: o.built }, "How I made it"));
  const bar = el("nav", { class: "bar", "aria-label": "Move between steps" }, count, back, hint, again, next, built);

  function redraw() {
    const step = steps[at]!, focus = document.activeElement?.id;
    screen.replaceChildren(el("section", { class: `screen s-${step.id}` }, el("div", { class: "in" }, ...step.draw())));
    refresh();
    if (focus && document.activeElement?.id !== focus) document.getElementById(focus)?.focus({ preventScroll: true });
  }
  /** Only the step names and the button, so typing in a box never redraws the box. */
  function refresh() {
    const reach = Math.min(seen, o.allowed()), n = steps[at]!.next();
    progress.replaceChildren(...o.steps.map((x, i) => el("li", {}, el("button", { type: "button", "aria-current": main() && i === at ? "step" : undefined, disabled: i > reach, onclick: () => open(x.id) }, el("span", { class: "sr" }, `Step ${i + 1}: `), x.label))));
    count.textContent = main() ? `Step ${at + 1} of ${steps.length}: ${steps[at]!.label}` : steps[at]!.label;
    back.hidden = at === 0 && !steps[at]!.back;
    about.hidden = at !== 0 || !main();
    const end = typeof n !== "string" && "again" in n;
    built.hidden = again.hidden = !end;
    if (end) again.textContent = n.label ?? "Try another";
    next.hidden = typeof n === "string" || end;
    hint.textContent = typeof n === "string" ? n : "";
    hint.hidden = typeof n !== "string";
    if (typeof n !== "string" && !("again" in n)) next.textContent = n.label;
  }
  function show(i: number, focus = true) {
    at = Math.max(0, Math.min(i, steps.length - 1, reachable()));
    if (main()) seen = Math.max(seen, at);
    redraw();
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focus) screen.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    document.title = `${steps[at]!.label} · ${o.product}`;
  }
  const address = (i: number) => { const { id } = steps[i]!, picked = main() && !i ? "" : o.picked(id); return `#${id}${picked && `/${picked}`}`; };
  /** Keeps what was just picked in the address, so a reload does too. */
  const keep = () => { try { history.replaceState(null, "", address(at)); } catch { /* some preview frames refuse address changes */ } };
  function go(i: number) {
    const to = Math.max(0, Math.min(i, steps.length - 1, reachable()));
    // Some preview frames refuse address changes. The steps still have to work there.
    if (address(to) !== (location.hash || address(0))) try { history.pushState(null, "", address(to)); } catch { /* only the browser's own Back is lost */ }
    show(to);
  }
  /** Goes to any screen by its name. */
  function open(id: string) { steps = o.side.some((x) => x.id === id) ? o.side : o.steps; go(steps.findIndex((x) => x.id === id)); }
  /** Shows what the address asks for. If it can't, the address is put right to match what is shown. */
  function fromAddress(focus: boolean) {
    const [id, picked = ""] = location.hash.slice(1).split("/"), side = o.side.some((x) => x.id === id);
    steps = side ? o.side : o.steps;
    const i = Math.max(0, steps.findIndex((x) => x.id === id));
    if (i || side) o.restore(picked, id!);
    show(i, focus);
    if (location.hash && location.hash !== address(at)) keep();
  }
  window.addEventListener("popstate", () => fromAddress(true));

  root.append(
    el("header", { class: "top" }, el("p", { class: "brand" }, o.product), el("a", { href: PORTFOLIO }, "← Jesse's site"), el("p", { class: "made-up" }, o.note)),
    el("nav", { class: "path", "aria-label": "Steps" }, progress),
    screen,
    about,
    bar,
    live);
  document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => { e.preventDefault(); screen.focus(); });
  return {
    go, open, redraw, keep,
    start: () => fromAddress(false),
    say: (t: string) => { live.textContent = t; },
  };
}

/** Every screen has one headline, and it takes focus when the screen changes. */
export const title = (text: string, sub?: string): Kid[] => [el("h1", { tabindex: "-1" }, text), sub ? el("p", { class: "sub" }, sub) : null];

/** The end of the demo is never a dead end: the other two apps by the question each answers, then the way home. */
export const OTHERS = [
  ["qf", "Which stores are people heading to?", "QueryForge", "https://jesseliebman.github.io/queryforge/"],
  ["pf", "What does our best ad say?", "ProductFoundry", "https://jesseliebman.github.io/productfoundry-ai/"],
] as const;
export const onward = (): HTMLElement => el("section", { class: "onward", "aria-labelledby": "onward-h" }, el("h2", { id: "onward-h" }, "Try another app"),
  el("ul", {}, ...OTHERS.map(([c, ask, name, href]) => el("li", {}, el("a", { class: `go ${c}`, href }, el("strong", {}, ask), el("span", {}, name))))),
  el("p", {}, el("a", { id: "home", href: PORTFOLIO }, "Back to Jesse's site")));
