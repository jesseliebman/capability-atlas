import type { Capability, Check, Entry } from "../core/types";
import { daysBetween, isStale, TODAY } from "../core/validate";
import { STATUS_LABEL } from "../core/workflow";
import { WIDGETS, defaultValues, type WidgetSpec } from "../core/widgets";
import { el } from "./dom";

export const MATURITY_NOTE: Record<Capability["maturity"], string> = {
  experimental: "Experimental: may change or disappear. No commitments.",
  beta: "Beta: in real use, but still changing.",
  stable: "Stable: supported, with a stated service level.",
  deprecated: "Deprecated: do not start new work with this.",
};

export const badge = (text: string, kind: string) => el("span", { class: `badge ${kind}` }, text);

const list = (items: string[], empty: string) => (items.length ? el("ul", {}, ...items.map((i) => el("li", {}, i))) : el("p", { class: "muted" }, empty));

/**
 * Renders one capability as a page. The published page and the editor preview both call this,
 * so what you preview is what readers get. `lookup` resolves a replacement's name; `href` builds links.
 */
export function renderCapabilityPage(c: Capability, opts: { lookup: (id: string) => Capability | undefined; href: (id: string) => string; today?: string; level?: 2 | 3 }): HTMLElement {
  const today = opts.today ?? TODAY;
  const h = (text: string) => el(opts.level === 3 ? "h3" : "h2", {}, text);
  const rep = c.replacedBy ? opts.lookup(c.replacedBy) : undefined;
  const stale = isStale(c, today);
  const age = isIsoLike(c.lastReviewed) ? daysBetween(c.lastReviewed, today) : null;

  return el(
    "article",
    { class: "capability" },
    el("p", { class: "meta" }, badge(c.domain, "domain"), badge(c.maturity === "deprecated" ? "Deprecated" : c.maturity[0]!.toUpperCase() + c.maturity.slice(1), `maturity ${c.maturity}`), c.aliases.length ? el("span", { class: "muted" }, `Also called: ${c.aliases.join(", ")}`) : null),
    el("p", { class: "maturity-note" }, MATURITY_NOTE[c.maturity]),
    c.maturity === "deprecated"
      ? el("p", { class: "callout warn" }, el("strong", {}, "Use instead: "), rep ? el("a", { href: opts.href(rep.id) }, rep.name) : "No valid replacement is set.")
      : null,
    el("section", {}, h("Summary"), el("p", { class: "lede" }, c.summary || "Not written yet.")),
    el("section", {}, h("What it does"), el("p", {}, c.whatItDoes || "Not written yet.")),
    el("section", {}, h("Who it is for"), list(c.audience, "No audience chosen.")),
    el("section", {}, h("Not for"), list(c.notFor, "No boundary stated.")),
    el("section", {}, h("How to engage"), c.howToEngage.length ? el("ol", {}, ...c.howToEngage.map((s) => el("li", {}, s))) : el("p", { class: "muted" }, "No steps given.")),
    el(
      "section",
      {},
      h("Service level and limits"),
      el("dl", {}, el("dt", {}, "Service level"), el("dd", {}, c.serviceLevel || "Not stated"), el("dt", {}, "Limits"), el("dd", {}, c.limits || "Not stated")),
    ),
    el("section", {}, h("Owner and contact"), el("p", {}, `${c.owner || "No owner"} · ${c.contact || "No contact"}`)),
    el(
      "section",
      {},
      h("Last reviewed"),
      el("p", {}, c.lastReviewed || "Not set", age !== null && age >= 0 ? ` (${age} day${age === 1 ? "" : "s"} before ${today})` : ""),
      stale ? el("p", { class: "callout warn" }, el("strong", {}, "Stale: "), "this page was last reviewed more than 180 days ago. Check with the owner before relying on it.") : null,
    ),
  );
}

const isIsoLike = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** Interactive sample for a capability. Labeled as synthetic. Results update as inputs change. */
export function renderWidget(spec: WidgetSpec): HTMLElement {
  const values = defaultValues(spec);
  const out = el("div", { class: "widget-out", "aria-live": "polite", id: `w-${spec.id}-out` });
  const explain = el("details", {}, el("summary", {}, "How was this worked out?"));
  const explainBody = el("ol", {});
  explain.append(explainBody);
  const errorEls: Record<string, HTMLElement> = {};

  const run = () => {
    const r = spec.run(values);
    out.replaceChildren();
    explainBody.replaceChildren();
    for (const [id, e] of Object.entries(errorEls)) {
      e.textContent = "";
      document.getElementById(`w-${spec.id}-${id}`)?.removeAttribute("aria-invalid");
    }
    if (!r.ok) {
      for (const [id, msg] of Object.entries(r.errors)) {
        if (errorEls[id]) errorEls[id].textContent = msg;
        document.getElementById(`w-${spec.id}-${id}`)?.setAttribute("aria-invalid", "true");
      }
      out.append(el("p", { class: "callout warn" }, `Fix ${Object.keys(r.errors).length} input${Object.keys(r.errors).length > 1 ? "s" : ""} to see a result.`));
      explain.hidden = true;
      return;
    }
    explain.hidden = false;
    out.append(el("dl", { class: "outputs" }, ...r.outputs.flatMap((o) => [el("dt", {}, o.label), el("dd", {}, o.value)])));
    for (const s of r.steps) explainBody.append(el("li", {}, s));
  };

  const fields = spec.inputs.map((i) => {
    const id = `w-${spec.id}-${i.id}`;
    const err = el("p", { class: "error", id: `${id}-err` });
    errorEls[i.id] = err;
    const described = [i.hint ? `${id}-hint` : "", `${id}-err`].filter(Boolean).join(" ");
    const control =
      i.kind === "select"
        ? el("select", { id, "aria-describedby": described, onchange: (e: Event) => { values[i.id] = (e.target as HTMLSelectElement).value; run(); } }, ...(i.options ?? []).map((o) => el("option", { value: o.value }, o.label)))
        : el("input", { id, type: "text", inputmode: "numeric", value: i.default, "aria-describedby": described, oninput: (e: Event) => { values[i.id] = (e.target as HTMLInputElement).value; run(); } });
    if (i.kind === "select") (control as HTMLSelectElement).value = i.default;
    return el("div", { class: "field" }, el("label", { for: id }, i.label), control, i.hint ? el("p", { class: "hint", id: `${id}-hint` }, i.hint) : null, err);
  });

  const root = el(
    "section",
    { class: "widget", "aria-labelledby": `w-${spec.id}-title` },
    el("h3", { id: `w-${spec.id}-title` }, spec.title),
    el("p", { class: "muted" }, `${spec.blurb} `, el("strong", {}, "Synthetic sample: "), "it runs in your browser and is not connected to any real service."),
    el("div", { class: "widget-grid" }, el("div", {}, ...fields), el("div", {}, el("h4", {}, "Result"), out, explain)),
  );
  run();
  return root;
}

export const widgetFor = (c: Capability) => (c.widget ? WIDGETS[c.widget] : undefined);

const ICON: Record<Check["status"], string> = { pass: "✓", warn: "!", fail: "✕" };
const WORD: Record<Check["status"], string> = { pass: "Pass", warn: "Warning", fail: "Fail" };
export function renderChecks(checks: Check[]): HTMLElement {
  return el(
    "ul",
    { class: "checks" },
    ...checks.map((c) =>
      el(
        "li",
        { class: `check ${c.status}` },
        el("span", { class: "icon", "aria-hidden": "true" }, ICON[c.status]),
        el("div", {}, el("p", { class: "check-title" }, el("span", { class: "sr" }, `${WORD[c.status]}: `), el("strong", {}, c.label), el("span", { class: "code" }, ` ${c.code}`), el("span", { class: "status-word" }, ` · ${WORD[c.status]}`)), el("p", { class: "muted" }, c.detail), c.status !== "pass" && c.fix ? el("p", { class: "fix" }, el("strong", {}, "Fix: "), c.fix) : null),
      ),
    ),
  );
}

export const statusBadge = (e: Entry) => badge(STATUS_LABEL[e.status], `status ${e.status}`);

export function renderAudit(e: Entry): HTMLElement {
  return el(
    "ol",
    { class: "audit" },
    ...e.history.map((h) => el("li", {}, el("span", { class: "when" }, h.at.replace("T", " ").replace("Z", " UTC")), el("span", {}, ` ${h.who} (${h.role}) `), el("strong", {}, h.action), h.comment ? el("span", { class: "muted" }, `: ${h.comment}`) : null)),
  );
}
