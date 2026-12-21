import type { Action, AtlasState, Capability, Entry, Persona, Result, Role, Status } from "./types";
import { checkReadiness, TODAY } from "./validate";

/** Simulated people. There is no real authentication: the role switcher picks one of these. */
export const PERSONAS: Persona[] = [
  { role: "author", name: "Alex Author" },
  { role: "reviewer", name: "Riley Reviewer" },
  { role: "admin", name: "Morgan Admin" },
];
export const ROLE_LABEL: Record<Role, string> = { author: "Author", reviewer: "Reviewer", admin: "Admin" };
export const STATUS_LABEL: Record<Status, string> = { draft: "Draft", in_review: "In review", approved: "Approved", published: "Published" };

export const MIN_COMMENT = 10;

export type WorkflowAction = "edit" | "submit" | "approve" | "reject" | "withdraw" | "publish" | "deprecate";
export interface Gate {
  allowed: boolean;
  /** When not allowed, why, in plain words. */
  reason: string;
}

/** Advance the simulated clock by 17 minutes, so every audit entry has a distinct, reproducible time. */
export function tick(now: string): string {
  return new Date(Date.parse(now) + 17 * 60_000).toISOString().replace(".000Z", "Z");
}

export const getEntry = (s: AtlasState, id: string) => s.entries.find((e) => e.cap.id === id);
export const published = (s: AtlasState) => s.entries.filter((e) => e.status === "published").map((e) => e.cap);
const others = (s: AtlasState, id: string) => s.entries.filter((e) => e.cap.id !== id).map((e) => e.cap);

export function readiness(s: AtlasState, id: string) {
  const e = getEntry(s, id);
  return e ? checkReadiness(e.cap, { others: others(s, id) }) : [];
}

const no = (reason: string): Gate => ({ allowed: false, reason });
const yes: Gate = { allowed: true, reason: "" };

/** Whether `who` may take `action` on entry `id`, and if not, why. The UI shows this reason on the disabled control. */
export function can(s: AtlasState, id: string, action: WorkflowAction, who: Persona): Gate {
  const e = getEntry(s, id);
  if (!e) return no("This capability does not exist.");
  const isAuthor = who.name === e.author;
  switch (action) {
    case "edit":
      if (e.status !== "draft") return no("Only drafts can be edited. The author can withdraw it back to draft first.");
      return isAuthor ? yes : no(`Only the author (${e.author}) can edit this draft.`);
    case "submit": {
      if (e.status !== "draft") return no("Only a draft can be submitted.");
      if (!isAuthor) return no(`Only the author (${e.author}) can submit this draft.`);
      const fails = readiness(s, id).filter((c) => c.status === "fail");
      return fails.length ? no(`${fails.length} readiness check${fails.length > 1 ? "s" : ""} fail: ${fails.map((c) => c.code).join(", ")}. Fix them first.`) : yes;
    }
    case "approve":
    case "reject":
      if (e.status !== "in_review") return no("Only an entry that is in review can be approved or rejected.");
      if (who.role !== "reviewer") return no("Switch to the Reviewer role to review.");
      if (isAuthor) return no("You wrote this entry, so you cannot review it. A different reviewer must.");
      return yes;
    case "withdraw":
      if (e.status !== "in_review" && e.status !== "approved") return no("Only an entry in review or approved can be withdrawn.");
      return isAuthor ? yes : no(`Only the author (${e.author}) can withdraw this entry.`);
    case "publish": {
      if (e.status !== "approved") return no("Only an approved entry can be published.");
      if (who.role !== "admin") return no("Switch to the Admin role to publish.");
      const fails = readiness(s, id).filter((c) => c.status === "fail");
      if (fails.length) return no(`Checks no longer pass: ${fails.map((c) => c.code).join(", ")}.`);
      const rep = e.cap.replacedBy ? getEntry(s, e.cap.replacedBy) : undefined;
      if (e.cap.maturity === "deprecated" && rep?.status !== "published") return no("The replacement must be published first.");
      return yes;
    }
    case "deprecate":
      if (e.status !== "published") return no("Only a published capability can be deprecated.");
      if (e.cap.maturity === "deprecated") return no("Already deprecated.");
      return who.role === "admin" ? yes : no("Switch to the Admin role to deprecate.");
  }
}

function record(s: AtlasState, id: string, who: Persona, action: Action, comment: string, patch: Partial<Entry> = {}): AtlasState {
  const now = tick(s.now);
  return {
    now,
    entries: s.entries.map((e) => (e.cap.id === id ? { ...e, ...patch, history: [...e.history, { at: now, who: who.name, role: who.role, action, comment }] } : e)),
  };
}

export const blankCapability = (id: string, today: string): Capability => ({
  id, name: "", aliases: [], domain: "Platform", maturity: "experimental", summary: "", whatItDoes: "", audience: [], notFor: [], howToEngage: [], serviceLevel: "", limits: "", owner: "", contact: "", lastReviewed: today,
});

export function createDraft(s: AtlasState, who: Persona, cap?: Partial<Capability>, how: Action = "created"): { state: AtlasState; id: string } {
  const n = 1 + Math.max(0, ...s.entries.map((e) => Number(/^draft-(\d+)$/.exec(e.cap.id)?.[1] ?? 0)));
  const id = `draft-${n}`;
  const now = tick(s.now);
  const entry: Entry = {
    cap: { ...blankCapability(id, TODAY), ...cap, id },
    status: "draft",
    author: who.name,
    history: [{ at: now, who: who.name, role: who.role, action: how, comment: how === "imported" ? "Imported from JSON." : "Started from the template." }],
  };
  return { state: { now, entries: [...s.entries, entry] }, id };
}

export function editDraft(s: AtlasState, id: string, who: Persona, patch: Partial<Capability>): Result<AtlasState> {
  const g = can(s, id, "edit", who);
  if (!g.allowed) return { ok: false, reason: g.reason };
  return { ok: true, value: { ...s, entries: s.entries.map((e) => (e.cap.id === id ? { ...e, cap: { ...e.cap, ...patch, id } } : e)) } };
}

const step = (s: AtlasState, id: string, who: Persona, action: WorkflowAction, event: Action, status: Status, comment: string): Result<AtlasState> => {
  const g = can(s, id, action, who);
  return g.allowed ? { ok: true, value: record(s, id, who, event, comment, { status }) } : { ok: false, reason: g.reason };
};

export const submit = (s: AtlasState, id: string, who: Persona, note = "") => step(s, id, who, "submit", "submitted", "in_review", note || "Submitted for review.");
export const approve = (s: AtlasState, id: string, who: Persona, note = "") => step(s, id, who, "approve", "approved", "approved", note || "Approved.");
export const withdraw = (s: AtlasState, id: string, who: Persona) => step(s, id, who, "withdraw", "withdrawn", "draft", "Withdrawn to draft. Any approval no longer applies.");

export function reject(s: AtlasState, id: string, who: Persona, comment: string): Result<AtlasState> {
  if (comment.trim().length < MIN_COMMENT) return { ok: false, reason: `A rejection needs a comment of at least ${MIN_COMMENT} characters, so the author knows what to fix.` };
  return step(s, id, who, "reject", "rejected", "draft", comment.trim());
}

export const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "capability";

/** Publishing gives a draft its permanent, readable id (from the name). */
export function publish(s: AtlasState, id: string, who: Persona): Result<{ state: AtlasState; id: string }> {
  const g = can(s, id, "publish", who);
  if (!g.allowed) return { ok: false, reason: g.reason };
  const e = getEntry(s, id)!;
  let newId = id;
  if (/^draft-\d+$/.test(id)) {
    const base = slugify(e.cap.name);
    newId = base;
    for (let i = 2; s.entries.some((x) => x.cap.id === newId); i++) newId = `${base}-${i}`;
  }
  let next = record(s, id, who, "published", newId === id ? "Published." : `Published as "${newId}".`, { status: "published" });
  if (newId !== id) next = { ...next, entries: next.entries.map((x) => (x.cap.id === id ? { ...x, cap: { ...x.cap, id: newId } } : x)) };
  return { ok: true, value: { state: next, id: newId } };
}

export function deprecate(s: AtlasState, id: string, who: Persona, replacementId: string): Result<AtlasState> {
  const g = can(s, id, "deprecate", who);
  if (!g.allowed) return { ok: false, reason: g.reason };
  const rep = getEntry(s, replacementId);
  if (!rep || rep.status !== "published" || rep.cap.maturity === "deprecated" || replacementId === id) return { ok: false, reason: "Name an existing, published, non-deprecated capability as the replacement." };
  const now = tick(s.now);
  const e = getEntry(s, id)!;
  return {
    ok: true,
    value: {
      now,
      entries: s.entries.map((x) =>
        x.cap.id === id
          ? { ...x, cap: { ...e.cap, maturity: "deprecated", replacedBy: replacementId }, history: [...x.history, { at: now, who: who.name, role: who.role, action: "deprecated", comment: `Replaced by ${rep.cap.name}.` }] }
          : x,
      ),
    },
  };
}
