import { AUDIENCES, DOMAINS, MATURITIES, type Capability } from "./types";
import { WIDGETS } from "./widgets";
import { isIsoDate, isStale } from "./validate";

export const SCHEMA = "capability-atlas/v1";

export function toMarkdown(c: Capability, today?: string): string {
  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- None stated");
  return [
    `# ${c.name}`,
    "",
    `**${c.domain}** · ${c.maturity}${c.replacedBy ? ` · replaced by \`${c.replacedBy}\`` : ""}`,
    "",
    `> ${c.summary}`,
    "",
    "## What it does",
    c.whatItDoes,
    "",
    "## Who it is for",
    list(c.audience),
    "",
    "## Not for",
    list(c.notFor),
    "",
    "## How to engage",
    c.howToEngage.length ? c.howToEngage.map((x, i) => `${i + 1}. ${x}`).join("\n") : "- None stated",
    "",
    "## Service level and limits",
    `- Service level: ${c.serviceLevel || "Not stated"}`,
    `- Limits: ${c.limits || "Not stated"}`,
    "",
    "## Owner and contact",
    `${c.owner} · ${c.contact}`,
    "",
    `Last reviewed ${c.lastReviewed}${isStale(c, today) ? " (stale: older than 180 days)" : ""}.`,
    "",
  ].join("\n");
}

export const toJSON = (c: Capability) => JSON.stringify({ schema: SCHEMA, capability: c }, null, 2);

export type ParseResult = { ok: true; value: Capability } | { ok: false; reasons: string[] };

/** Validates an exported file. Reports every problem found, not only the first. */
export function parseCapability(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reasons: ["The file is not valid JSON."] };
  }
  const reasons: string[] = [];
  if (typeof raw !== "object" || raw === null) return { ok: false, reasons: ["Expected a JSON object."] };
  const root = raw as Record<string, unknown>;
  if (root.schema !== SCHEMA) reasons.push(`"schema" must be "${SCHEMA}".`);
  const c = root.capability as Record<string, unknown> | undefined;
  if (typeof c !== "object" || c === null) return { ok: false, reasons: [...reasons, '"capability" must be an object.'] };

  const str = (k: string) => {
    if (typeof c[k] !== "string") reasons.push(`"${k}" must be text.`);
    return typeof c[k] === "string" ? (c[k] as string) : "";
  };
  const strs = (k: string) => {
    const v = c[k];
    if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) {
      reasons.push(`"${k}" must be a list of text.`);
      return [];
    }
    return v as string[];
  };
  const oneOf = <T extends string>(k: string, allowed: readonly T[]) => {
    const v = c[k];
    if (typeof v !== "string" || !allowed.includes(v as T)) reasons.push(`"${k}" must be one of: ${allowed.join(", ")}.`);
    return v as T;
  };

  const cap: Capability = {
    id: str("id"),
    name: str("name"),
    aliases: strs("aliases"),
    domain: oneOf("domain", DOMAINS),
    maturity: oneOf("maturity", MATURITIES),
    summary: str("summary"),
    whatItDoes: str("whatItDoes"),
    audience: strs("audience") as Capability["audience"],
    notFor: strs("notFor"),
    howToEngage: strs("howToEngage"),
    serviceLevel: str("serviceLevel"),
    limits: str("limits"),
    owner: str("owner"),
    contact: str("contact"),
    lastReviewed: str("lastReviewed"),
  };
  const bad = cap.audience.filter((a) => !(AUDIENCES as readonly string[]).includes(a));
  if (bad.length) reasons.push(`"audience" has unknown values: ${bad.join(", ")}.`);
  if (typeof c.lastReviewed === "string" && !isIsoDate(c.lastReviewed)) reasons.push('"lastReviewed" must be a date like 2026-11-30.');
  if (c.replacedBy !== undefined) {
    if (typeof c.replacedBy === "string") cap.replacedBy = c.replacedBy;
    else reasons.push('"replacedBy" must be text.');
  }
  if (c.widget !== undefined) {
    if (typeof c.widget === "string" && c.widget in WIDGETS) cap.widget = c.widget as Capability["widget"];
    else reasons.push(`"widget" must be one of: ${Object.keys(WIDGETS).join(", ")}.`);
  }
  return reasons.length ? { ok: false, reasons } : { ok: true, value: cap };
}
