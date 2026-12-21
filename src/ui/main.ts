import { initialAtlas } from "../data/seed";
import { parseCapability, toJSON, toMarkdown } from "../core/export";
import { facetCounts, find, gaps, noFilters, type Filters } from "../core/search";
import { AUDIENCES, DOMAINS, MATURITIES, type AtlasState, type Capability, type Persona } from "../core/types";
import { hasFailures, isStale, summarize, TODAY } from "../core/validate";
import { approve, can, createDraft, deprecate, editDraft, getEntry, PERSONAS, publish, published, readiness, reject, ROLE_LABEL, STATUS_LABEL, submit, withdraw, type WorkflowAction } from "../core/workflow";
import { el } from "./dom";
import { badge, renderAudit, renderCapabilityPage, renderChecks, renderWidget, statusBadge, widgetFor } from "./page";
import "./styles.css";

let atlas: AtlasState = initialAtlas();
let persona: Persona = PERSONAS[0]!;
let query = "";
let filters: Filters = noFilters();

const app = document.getElementById("app")!;
const statusEl = el("div", { class: "sr", role: "status", "aria-live": "polite" });
const mainEl = el("main", { id: "main", tabindex: "-1" });

const caps = () => published(atlas);
const lookup = (id: string) => atlas.entries.find((e) => e.cap.id === id)?.cap;
const href = (id: string) => `#/c/${encodeURIComponent(id)}`;
const announce = (msg: string) => {
  statusEl.textContent = "";
  setTimeout(() => (statusEl.textContent = msg), 30);
};
const go = (hash: string) => {
  if (location.hash === hash) render();
  else location.hash = hash;
};

/* ---------- shell ---------- */
function header(): HTMLElement {
  const roleSelect = el(
    "select",
    {
      id: "role",
      onchange: (e: Event) => {
        persona = PERSONAS.find((p) => p.role === (e.target as HTMLSelectElement).value)!;
        announce(`Now acting as ${persona.name}, ${ROLE_LABEL[persona.role]}.`);
        render(false);
      },
    },
    ...PERSONAS.map((p) => el("option", { value: p.role }, `${ROLE_LABEL[p.role]} (${p.name})`)),
  );
  roleSelect.value = persona.role;
  return el(
    "header",
    { class: "top" },
    el(
      "div",
      { class: "bar" },
      el("a", { class: "brand", href: "#/" }, "Capability Atlas"),
      el("nav", { "aria-label": "Main" }, el("a", { href: "#/" }, "Discover"), el("a", { href: "#/work" }, "Workbench"), el("a", { href: "#/gaps" }, "Gaps")),
      el("div", { class: "role" }, el("label", { for: "role" }, "Acting as (simulated)"), roleSelect),
    ),
    el("p", { class: "pills" }, badge("Fictional company: Tidewater Co-op", "pill"), badge("Synthetic data", "pill"), badge("Roles are a simulation, no sign-in", "pill")),
    statusEl,
  );
}

function shell() {
  app.replaceChildren(header(), mainEl, el("footer", {}, el("p", {}, "Capability Atlas is a portfolio demo. Everything here is fictional. Nothing is saved: reload to start over."), el("p", {}, el("a", { href: "https://github.com/jesseliebman/capability-atlas" }, "Source on GitHub"))));
}

/* ---------- routing ---------- */
function render(moveFocus = true) {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [, view, arg] = raw.split("/");
  const v = view ?? "";
  let title = "Discover";
  mainEl.replaceChildren();
  if (v === "") title = viewDiscover();
  else if (v === "c" && arg) title = viewCapability(decodeURIComponent(arg));
  else if (v === "work") title = viewWork();
  else if (v === "edit" && arg) title = viewEdit(decodeURIComponent(arg));
  else if (v === "gaps") title = viewGaps();
  else title = viewNotFound();
  document.title = `${title} · Capability Atlas`;
  // keep the header's role switcher in step with the current persona
  const sel = document.getElementById("role") as HTMLSelectElement | null;
  if (sel) sel.value = persona.role;
  document.querySelectorAll<HTMLAnchorElement>("nav a").forEach((a) => {
    const on = (a.getAttribute("href") === "#/" && v === "") || a.getAttribute("href") === `#/${v}`;
    on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  if (moveFocus) {
    window.scrollTo(0, 0);
    mainEl.querySelector<HTMLElement>("h1")?.setAttribute("tabindex", "-1");
    mainEl.querySelector<HTMLElement>("h1")?.focus();
    announce(`${title}.`);
  }
}

/* ---------- Discover ---------- */
function viewDiscover(): string {
  const results = el("div", {});
  const facets = el("div", { class: "facets" });
  const count = el("p", { class: "count", role: "status" });

  const draw = () => {
    const published = caps();
    const hits = find(published, query, filters);
    const fc = facetCounts(published, query, filters);
    count.textContent = `${hits.length} of ${published.length} capabilities`;
    results.replaceChildren(
      hits.length
        ? el("ul", { class: "cards" }, ...hits.map(card))
        : el("div", { class: "empty" }, el("p", {}, "No capability matches. Try fewer words, or remove a filter."), el("button", { class: "btn secondary", type: "button", onclick: () => { query = ""; filters = noFilters(); (document.getElementById("q") as HTMLInputElement).value = ""; draw(); announce("Search and filters cleared."); } }, "Clear search and filters")),
    );
    facets.replaceChildren(
      facet("Domain", "domain", DOMAINS, fc.domain),
      facet("Maturity", "maturity", MATURITIES, fc.maturity),
      facet("Audience", "audience", AUDIENCES, fc.audience),
    );
  };

  function facet<T extends string>(label: string, key: keyof Filters, values: readonly T[], counts: Record<T, number>) {
    return el(
      "fieldset",
      {},
      el("legend", {}, label),
      ...values.map((v) => {
        const id = `f-${key}-${v.replace(/\s+/g, "-")}`;
        const checked = (filters[key] as string[]).includes(v);
        return el(
          "div",
          { class: "opt" },
          el("input", {
            type: "checkbox", id, checked,
            onchange: (e: Event) => {
              const on = (e.target as HTMLInputElement).checked;
              const cur = filters[key] as string[];
              (filters[key] as string[]) = on ? [...cur, v] : cur.filter((x) => x !== v);
              draw();
              document.getElementById(id)?.focus();
            },
          }),
          el("label", { for: id }, `${v[0]!.toUpperCase()}${v.slice(1)} `, el("span", { class: "n" }, `(${counts[v]})`)),
        );
      }),
    );
  }

  function card(c: Capability) {
    const rep = c.replacedBy ? lookup(c.replacedBy) : undefined;
    return el(
      "li",
      { class: "card" },
      el("h2", {}, el("a", { href: href(c.id) }, c.name)),
      el("p", { class: "meta" }, badge(c.domain, "domain"), badge(c.maturity === "deprecated" ? "Deprecated" : c.maturity[0]!.toUpperCase() + c.maturity.slice(1), `maturity ${c.maturity}`), isStale(c) ? badge("Review is stale", "stale") : null, c.widget ? badge("Live sample", "sample") : null),
      el("p", {}, c.summary),
      rep ? el("p", { class: "muted" }, "Use instead: ", el("a", { href: href(rep.id) }, rep.name)) : null,
      el("p", { class: "muted" }, `${c.owner} · for ${c.audience.join(", ")}`),
    );
  }

  mainEl.append(
    el("h1", {}, "Find a capability"),
    el("p", { class: "lede" }, "What can other teams at Tidewater Co-op do for you, and how do you ask? Search, filter, then open a page."),
    el("div", { class: "search" }, el("label", { for: "q" }, "Search capabilities"), el("input", { id: "q", type: "search", value: query, autocomplete: "off", oninput: (e: Event) => { query = (e.target as HTMLInputElement).value; draw(); } })),
    count,
    el("div", { class: "layout" }, el("aside", { "aria-label": "Filters" }, facets), el("section", { "aria-label": "Results" }, results)),
  );
  draw();
  return "Discover";
}

/* ---------- Capability page ---------- */
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = el("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function viewCapability(id: string): string {
  const e = getEntry(atlas, id);
  if (!e) return viewNotFound();
  const c = e.cap;
  const comment = el("textarea", { id: "wf-comment", rows: "3" }) as HTMLTextAreaElement;
  const replacement = el("select", { id: "wf-replacement" }, el("option", { value: "" }, "Choose a replacement"), ...caps().filter((x) => x.id !== id && x.maturity !== "deprecated").map((x) => el("option", { value: x.id }, x.name))) as HTMLSelectElement;

  const act = (label: string, action: WorkflowAction, run: () => { ok: boolean; reason?: string; next?: AtlasState; to?: string }, extra: { primary?: boolean } = {}) => {
    const g = can(atlas, id, action, persona);
    const rid = `why-${action}`;
    return el(
      "li",
      {},
      el("button", { type: "button", class: `btn ${extra.primary ? "" : "secondary"}`, disabled: !g.allowed, "aria-describedby": g.allowed ? undefined : rid, onclick: () => {
        const r = run();
        if (!r.ok) { announce(r.reason ?? "Not allowed."); const m = document.getElementById("wf-msg"); if (m) m.textContent = r.reason ?? ""; return; }
        atlas = r.next!;
        announce(`${label} done. Status is now ${STATUS_LABEL[getEntry(atlas, r.to ?? id)!.status]}.`);
        go(href(r.to ?? id));
        document.getElementById("wf-heading")?.focus();
      } }, label),
      g.allowed ? null : el("p", { class: "why", id: rid }, g.reason),
    );
  };
  const step = (fn: (s: AtlasState) => ReturnType<typeof submit>) => () => {
    const r = fn(atlas);
    return r.ok ? { ok: true, next: r.value } : { ok: false, reason: r.reason };
  };

  const actions: HTMLElement[] = [];
  if (e.status === "draft") {
    const g = can(atlas, id, "edit", persona);
    actions.push(el("li", {}, g.allowed ? el("a", { class: "btn secondary", href: `#/edit/${encodeURIComponent(id)}` }, "Edit draft") : el("span", {}, el("button", { type: "button", class: "btn secondary", disabled: true, "aria-describedby": "why-edit" }, "Edit draft"), el("p", { class: "why", id: "why-edit" }, g.reason))));
    actions.push(act("Submit for review", "submit", step((s) => submit(s, id, persona, comment.value)), { primary: true }));
  }
  if (e.status === "in_review") {
    actions.push(act("Approve", "approve", step((s) => approve(s, id, persona, comment.value)), { primary: true }), act("Reject", "reject", step((s) => reject(s, id, persona, comment.value))), act("Withdraw to draft", "withdraw", step((s) => withdraw(s, id, persona))));
  }
  if (e.status === "approved") {
    actions.push(
      act("Publish", "publish", () => {
        const r = publish(atlas, id, persona);
        return r.ok ? { ok: true, next: r.value.state, to: r.value.id } : { ok: false, reason: r.reason };
      }, { primary: true }),
      act("Withdraw to draft", "withdraw", step((s) => withdraw(s, id, persona))),
    );
  }
  if (e.status === "published" && c.maturity !== "deprecated") {
    actions.push(act("Deprecate", "deprecate", () => {
      const r = deprecate(atlas, id, persona, replacement.value);
      return r.ok ? { ok: true, next: r.value } : { ok: false, reason: r.reason };
    }));
  }

  const widget = widgetFor(c);
  mainEl.append(
    el("p", { class: "crumb" }, el("a", { href: "#/" }, "Discover"), " / ", c.name || "Untitled"),
    el("h1", {}, c.name || "Untitled capability"),
    el("p", {}, statusBadge(e), e.status !== "published" ? el("span", { class: "muted" }, ` Not visible in Discover until it is published. Author: ${e.author}.`) : null),
    el("div", { class: "page-grid" },
      el("div", {}, renderCapabilityPage(c, { lookup, href }), widget ? renderWidget(widget) : el("p", { class: "muted" }, "No live sample for this capability yet.")),
      el("aside", { "aria-label": "Workflow and history" },
        el("section", { class: "panel" }, el("h2", { id: "wf-heading", tabindex: "-1" }, "Publishing workflow"),
          el("p", { class: "muted" }, `You are acting as ${persona.name} (${ROLE_LABEL[persona.role]}). This is a simulation.`),
          actions.length ? el("div", {}, el("div", { class: "field" }, el("label", { for: "wf-comment" }, "Comment (needed to reject, optional otherwise)"), comment), e.status === "published" ? el("div", { class: "field" }, el("label", { for: "wf-replacement" }, "Replacement (needed to deprecate)"), replacement) : null, el("ul", { class: "actions" }, ...actions), el("p", { class: "error", id: "wf-msg" })) : el("p", { class: "muted" }, e.status === "published" ? "Already deprecated. No further actions." : "No actions."),
        ),
        el("section", { class: "panel" }, el("h2", {}, "Audit trail"), renderAudit(e)),
        el("section", { class: "panel" }, el("h2", {}, "Export"), el("p", { class: "muted" }, "Download this page, or share its JSON so someone else can import it as a draft."), el("div", { class: "row" }, el("button", { type: "button", class: "btn secondary", onclick: () => download(`${c.id}.md`, toMarkdown(c), "text/markdown") }, "Download Markdown"), el("button", { type: "button", class: "btn secondary", onclick: () => download(`${c.id}.json`, toJSON(c), "application/json") }, "Download JSON"))),
      ),
    ),
  );
  return c.name || "Capability";
}

/* ---------- Workbench ---------- */
function viewWork(): string {
  const msg = el("p", { class: "error", id: "import-msg", role: "alert" });
  const area = el("textarea", { id: "import-text", rows: "6", "aria-describedby": "import-msg" }) as HTMLTextAreaElement;
  mainEl.append(
    el("h1", {}, "Workbench"),
    el("p", { class: "lede" }, "Every entry and where it is in the publishing workflow. Start a new capability, or open one to review it."),
    el("div", { class: "row" },
      el("button", { type: "button", class: "btn", onclick: () => {
        const r = createDraft(atlas, persona);
        atlas = r.state;
        announce(`New draft created by ${persona.name}.`);
        go(`#/edit/${r.id}`);
      } }, "New capability from template"),
    ),
    el("div", { class: "table-wrap" },
      el("table", {},
        el("caption", { class: "sr" }, "All entries and their workflow status"),
        el("thead", {}, el("tr", {}, ...["Capability", "Status", "Author", "Latest event", "Actions"].map((h) => el("th", { scope: "col" }, h)))),
        el("tbody", {}, ...atlas.entries.map((en) => {
          const last = en.history.at(-1)!;
          const g = can(atlas, en.cap.id, "edit", persona);
          return el("tr", {}, el("th", { scope: "row" }, en.cap.name || "Untitled"), el("td", {}, statusBadge(en)), el("td", {}, en.author), el("td", {}, `${last.action} by ${last.who}`), el("td", {}, el("a", { href: href(en.cap.id) }, "Open", el("span", { class: "sr" }, ` ${en.cap.name || "untitled entry"}`)), g.allowed ? el("span", {}, " · ", el("a", { href: `#/edit/${en.cap.id}` }, "Edit", el("span", { class: "sr" }, ` ${en.cap.name || "untitled entry"}`))) : null));
        })),
      ),
    ),
    el("details", {}, el("summary", {}, "Import a capability from JSON"), el("div", { class: "field" }, el("label", { for: "import-text" }, "Paste an exported JSON file"), area, msg, el("button", { type: "button", class: "btn secondary", onclick: () => {
      const r = parseCapability(area.value);
      if (!r.ok) { msg.replaceChildren(el("span", {}, `${r.reasons.length} problem${r.reasons.length > 1 ? "s" : ""} found:`), el("ul", {}, ...r.reasons.map((x) => el("li", {}, x)))); return; }
      const d = createDraft(atlas, persona, r.value, "imported");
      atlas = d.state;
      announce("Imported as a new draft.");
      go(`#/edit/${d.id}`);
    } }, "Import as draft"))),
    el("section", { class: "panel" }, el("h2", {}, "Try the workflow"), el("ol", {}, el("li", {}, "As Author, start a new capability and fix the failing checks."), el("li", {}, "Submit it, switch to Reviewer, and reject it with a comment."), el("li", {}, "Switch back, fix it, resubmit, then approve it as Reviewer."), el("li", {}, "Switch to Admin and publish. It appears in Discover."))),
  );
  return "Workbench";
}

/* ---------- Editor ---------- */
function viewEdit(id: string): string {
  const e = getEntry(atlas, id);
  if (!e) return viewNotFound();
  const g = can(atlas, id, "edit", persona);
  if (!g.allowed) {
    mainEl.append(el("h1", {}, "Cannot edit"), el("p", { class: "callout warn" }, g.reason), el("p", {}, el("a", { href: href(id) }, "Open the page"), " · ", el("a", { href: "#/work" }, "Back to the workbench")));
    return "Cannot edit";
  }
  const checksHost = el("div", {});
  const previewHost = el("div", { class: "preview" });
  const submitHost = el("div", {});
  const live = el("div", { class: "sr", role: "status", "aria-live": "polite" });
  let lastSummary = "";

  const patch = (p: Partial<Capability>) => {
    const r = editDraft(atlas, id, persona, p);
    if (r.ok) atlas = r.value;
    refresh();
  };

  function refresh() {
    const cur = getEntry(atlas, id)!.cap;
    const checks = readiness(atlas, id);
    const sm = summarize(checks);
    checksHost.replaceChildren(el("p", { class: "count" }, `${sm.fail} failing · ${sm.warn} warnings · ${sm.pass} passing`), renderChecks(checks));
    previewHost.replaceChildren(el("p", { class: "preview-name" }, el("strong", {}, cur.name || "Untitled capability")), renderCapabilityPage(cur, { lookup, href, level: 3 }));
    const sg = can(atlas, id, "submit", persona);
    submitHost.replaceChildren(el("button", { type: "button", class: "btn", disabled: !sg.allowed, "aria-describedby": sg.allowed ? undefined : "why-submit", onclick: () => {
      const r = submit(atlas, id, persona);
      if (!r.ok) return;
      atlas = r.value;
      announce("Submitted for review.");
      go(href(id));
    } }, "Submit for review"), sg.allowed ? el("p", { class: "muted" }, hasFailures(checks) ? "" : "No failing checks. Warnings do not block submission.") : el("p", { class: "why", id: "why-submit" }, sg.reason));
    const summary = `${sm.fail} failing checks, ${sm.warn} warnings`;
    if (summary !== lastSummary) { live.textContent = summary; lastSummary = summary; }
  }

  const cur = e.cap;
  const text = (key: "name" | "summary" | "whatItDoes" | "serviceLevel" | "limits" | "owner" | "contact" | "lastReviewed", label: string, o: { area?: boolean; hint?: string } = {}) => {
    const fid = `e-${key}`;
    const control = o.area
      ? el("textarea", { id: fid, rows: "3", value: cur[key], "aria-describedby": o.hint ? `${fid}-hint` : undefined, oninput: (ev: Event) => patch({ [key]: (ev.target as HTMLTextAreaElement).value }) })
      : el("input", { id: fid, type: "text", value: cur[key], "aria-describedby": o.hint ? `${fid}-hint` : undefined, oninput: (ev: Event) => patch({ [key]: (ev.target as HTMLInputElement).value }) });
    return el("div", { class: "field" }, el("label", { for: fid }, label), control, o.hint ? el("p", { class: "hint", id: `${fid}-hint` }, o.hint) : null);
  };
  const lines = (key: "notFor" | "howToEngage", label: string, hint: string) => {
    const fid = `e-${key}`;
    return el("div", { class: "field" }, el("label", { for: fid }, label), el("textarea", { id: fid, rows: "4", value: cur[key].join("\n"), "aria-describedby": `${fid}-hint`, oninput: (ev: Event) => patch({ [key]: (ev.target as HTMLTextAreaElement).value.split("\n").filter((l) => l.trim()) }) }), el("p", { class: "hint", id: `${fid}-hint` }, hint));
  };
  const select = <T extends string>(key: "domain" | "maturity", label: string, values: readonly T[]) => {
    const fid = `e-${key}`;
    const s = el("select", { id: fid, onchange: (ev: Event) => patch({ [key]: (ev.target as HTMLSelectElement).value } as Partial<Capability>) }, ...values.map((v) => el("option", { value: v }, v))) as HTMLSelectElement;
    s.value = cur[key];
    return el("div", { class: "field" }, el("label", { for: fid }, label), s);
  };
  const replacedBy = el("select", { id: "e-replacedBy", onchange: (ev: Event) => patch({ replacedBy: (ev.target as HTMLSelectElement).value || undefined }) }, el("option", { value: "" }, "None"), ...caps().map((c) => el("option", { value: c.id }, c.name))) as HTMLSelectElement;
  replacedBy.value = cur.replacedBy ?? "";

  const audience = el("fieldset", {}, el("legend", {}, "Who it is for"), ...AUDIENCES.map((a) => {
    const aid = `e-aud-${a.replace(/\s+/g, "-")}`;
    return el("div", { class: "opt" }, el("input", { type: "checkbox", id: aid, checked: cur.audience.includes(a), onchange: () => {
      const now = getEntry(atlas, id)!.cap.audience;
      patch({ audience: now.includes(a) ? now.filter((x) => x !== a) : [...now, a] });
    } }), el("label", { for: aid }, a));
  }));

  mainEl.append(
    el("p", { class: "crumb" }, el("a", { href: "#/work" }, "Workbench"), " / Edit"),
    el("h1", {}, cur.name ? `Edit: ${cur.name}` : "New capability"),
    el("p", { class: "lede" }, `You are editing a draft as ${persona.name}. Readiness checks update as you type, and the preview is the same page readers will see.`),
    live,
    el("div", { class: "edit-grid" },
      el("form", { onsubmit: (ev: Event) => ev.preventDefault(), "aria-label": "Capability template" },
        text("name", "Name"),
        el("div", { class: "field" }, el("label", { for: "e-aliases" }, "Other names people search for"), el("input", { id: "e-aliases", type: "text", value: cur.aliases.join(", "), "aria-describedby": "e-aliases-hint", oninput: (ev: Event) => patch({ aliases: (ev.target as HTMLInputElement).value.split(",").map((x) => x.trim()).filter(Boolean) }) }), el("p", { class: "hint", id: "e-aliases-hint" }, "Separate with commas.")),
        select("domain", "Domain", DOMAINS),
        select("maturity", "Maturity", MATURITIES),
        el("div", { class: "field" }, el("label", { for: "e-replacedBy" }, "Replaced by (deprecated only)"), replacedBy),
        text("summary", "Summary", { area: true, hint: "40 to 200 characters." }),
        text("whatItDoes", "What it does", { area: true, hint: "At least 60 characters. What goes in, what comes out." }),
        audience,
        lines("notFor", "Not for", "One item per line."),
        lines("howToEngage", "How to engage", "One step per line, at least two."),
        text("serviceLevel", "Service level"),
        text("limits", "Limits"),
        text("owner", "Owning team"),
        text("contact", "Contact", { hint: "A team email or a channel such as #platform-help." }),
        text("lastReviewed", "Last reviewed", { hint: "Format YYYY-MM-DD. Reference date for this demo is " + TODAY + "." }),
      ),
      el("div", {},
        el("section", { class: "panel" }, el("h2", {}, "Readiness checks"), checksHost, submitHost),
        el("section", { class: "panel" }, el("h2", {}, "Preview"), previewHost),
      ),
    ),
  );
  refresh();
  return "Edit capability";
}

/* ---------- Gaps ---------- */
function viewGaps(): string {
  const g = gaps(caps());
  const link = (c: Capability) => el("li", {}, el("a", { href: href(c.id) }, c.name), el("span", { class: "muted" }, ` · ${c.owner} · last reviewed ${c.lastReviewed}`));
  mainEl.append(
    el("h1", {}, "Gaps and stale pages"),
    el("p", { class: "lede" }, `What the Atlas is missing or has let go stale, as of ${TODAY}. Published capabilities only.`),
    el("section", { class: "panel" }, el("h2", {}, "Domains with no stable capability"), g.domainsWithoutStable.length ? el("ul", {}, ...g.domainsWithoutStable.map((d) => el("li", {}, el("strong", {}, d), ` · ${caps().filter((c) => c.domain === d).map((c) => c.name).join(", ") || "nothing published"}`))) : el("p", {}, "Every domain has at least one stable capability.")),
    el("section", { class: "panel" }, el("h2", {}, "Pages not reviewed in 180 days"), g.stale.length ? el("ul", {}, ...g.stale.map(link)) : el("p", {}, "No stale pages.")),
    el("section", { class: "panel" }, el("h2", {}, "Deprecated with no valid replacement"), g.deprecatedWithoutReplacement.length ? el("ul", {}, ...g.deprecatedWithoutReplacement.map(link)) : el("p", {}, "None. Every deprecated capability points at a live replacement.")),
  );
  return "Gaps";
}

function viewNotFound(): string {
  mainEl.append(el("h1", {}, "Not found"), el("p", {}, "There is nothing at this address. It may have been renamed, or it only exists in a session that was reloaded."), el("p", {}, el("a", { href: "#/" }, "Go to Discover")));
  return "Not found";
}

shell();
// The skip link must not change the hash (the hash is the route). Focus main directly instead.
document.querySelector<HTMLAnchorElement>("a.skip")?.addEventListener("click", (e) => {
  e.preventDefault();
  mainEl.focus();
});
window.addEventListener("hashchange", () => render());
// First load: do not move focus, so keyboard users start at the top, at the skip link.
render(false);
