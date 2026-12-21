import type { Capability, Check } from "./types";

/** Fixed reference date so staleness is deterministic in tests and screenshots. */
export const TODAY = "2026-12-01";
export const STALE_DAYS = 180;

/** Acronyms the Atlas explains in its glossary. Others must be expanded inline, for example "Mean Error Rate (MER)". */
export const GLOSSARY: Record<string, string> = {
  API: "Application programming interface: a way for one system to ask another to do something.",
  SLA: "Service level agreement: what response and availability a team commits to.",
  UTC: "Coordinated Universal Time: the one clock used so times mean the same everywhere.",
  SKU: "Stock keeping unit: one sellable product variant.",
  ETA: "Estimated time of arrival.",
  CSV: "Comma-separated values: a plain table file.",
  JSON: "A plain-text format for structured data.",
  ID: "Identifier.",
  URL: "Web address.",
  QA: "Quality assurance.",
};

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

export const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export function isStale(cap: Capability, today = TODAY): boolean {
  return isIsoDate(cap.lastReviewed) && daysBetween(cap.lastReviewed, today) > STALE_DAYS;
}

/** Acronyms (2 to 6 capitals) that are neither in the glossary nor expanded inline as "Words (ABC)". */
export function unexplainedAcronyms(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/\b[A-Z]{2,6}\b/g)) {
    const a = m[0];
    if (GLOSSARY[a]) continue;
    if (new RegExp(`\\(${a}\\)`).test(text)) continue; // expanded inline
    found.add(a);
  }
  return [...found].sort();
}

const PLACEHOLDER = /\b(todo|tbd|lorem|ipsum|xxx|fixme)\b/i;
const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

export interface CheckContext {
  /** Other capabilities in the Atlas (not including the one being checked). */
  others: Capability[];
  today?: string;
}

/** The readiness checks. Each returns one Check; failures block submission, warnings do not. */
export function checkReadiness(cap: Capability, ctx: CheckContext): Check[] {
  const today = ctx.today ?? TODAY;
  const out: Check[] = [];
  const add = (code: string, label: string, status: Check["status"], detail: string, fix: string) => out.push({ code, label, status, detail, fix });
  const prose = [cap.summary, cap.whatItDoes, ...cap.howToEngage, cap.serviceLevel, cap.limits].join(" ");

  // AT001 name
  const nameLen = cap.name.trim().length;
  add("AT001", "Name", nameLen >= 3 && nameLen <= 60 ? "pass" : "fail", nameLen >= 3 && nameLen <= 60 ? "Name is present." : `Name is ${nameLen} characters; it needs 3 to 60.`, "Use a short noun phrase that says what the capability is.");

  // AT002 unique name
  const taken = new Set(ctx.others.flatMap((o) => [o.name, ...o.aliases].map((n) => n.trim().toLowerCase())));
  const clash = [cap.name, ...cap.aliases].map((n) => n.trim().toLowerCase()).filter((n) => n && taken.has(n));
  add("AT002", "Name is unique", clash.length ? "fail" : "pass", clash.length ? `Already used by another capability: ${clash.join(", ")}.` : "No other capability uses this name or alias.", "Rename it, or make it clear how it differs from the existing capability.");

  // AT003 summary
  const sl = cap.summary.trim().length;
  add("AT003", "Summary length", sl >= 40 && sl <= 200 ? "pass" : "fail", sl >= 40 && sl <= 200 ? "Summary is 40 to 200 characters." : `Summary is ${sl} characters; it needs 40 to 200.`, "Write one or two plain sentences a stranger could act on.");

  // AT004 owner and contact
  const contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cap.contact.trim()) || /^#[a-z0-9-]{2,}$/.test(cap.contact.trim());
  const ownerOk = cap.owner.trim().length >= 3;
  add("AT004", "Owner and contact", ownerOk && contactOk ? "pass" : "fail", ownerOk && contactOk ? "Owner and contact are present." : `${ownerOk ? "" : "Owner is missing. "}${contactOk ? "" : "Contact must be a team email or a channel such as #platform-help."}`.trim(), "Name the owning team and a shared contact, not a person.");

  // AT005 review date
  if (!isIsoDate(cap.lastReviewed)) add("AT005", "Review date", "fail", "Last reviewed is not a valid date (use YYYY-MM-DD).", "Enter the date a person last confirmed this page is accurate.");
  else if (daysBetween(today, cap.lastReviewed) > 0) add("AT005", "Review date", "fail", "Last reviewed is in the future.", "Use today's date or earlier.");
  else if (daysBetween(cap.lastReviewed, today) > STALE_DAYS) add("AT005", "Review date", "warn", `Last reviewed ${daysBetween(cap.lastReviewed, today)} days ago; pages older than ${STALE_DAYS} days are called stale.`, "Re-check the page, then update the date.");
  else add("AT005", "Review date", "pass", "Reviewed within the last 180 days.", "");

  // AT006 what it does
  const wl = cap.whatItDoes.trim().length;
  add("AT006", "What it does", wl >= 60 ? "pass" : "fail", wl >= 60 ? "Described." : `Only ${wl} characters; it needs at least 60.`, "Say what goes in, what comes out, and what changes for the user.");

  // AT007 audience
  add("AT007", "Audience", cap.audience.length ? "pass" : "fail", cap.audience.length ? `For: ${cap.audience.join(", ")}.` : "No audience chosen.", "Choose who should use this.");

  // AT008 how to engage
  const steps = cap.howToEngage.map((s) => s.trim()).filter(Boolean);
  const stepsOk = steps.length >= 2 && steps.every((s) => s.length >= 10);
  add("AT008", "How to engage", stepsOk ? "pass" : "fail", stepsOk ? `${steps.length} steps.` : steps.length < 2 ? `${steps.length} step; at least 2 are needed.` : "Each step needs at least 10 characters.", "List the actual steps to get started, in order.");

  // AT009 not for
  const nf = cap.notFor.map((s) => s.trim()).filter(Boolean);
  add("AT009", "Not for", nf.length ? "pass" : "warn", nf.length ? `${nf.length} boundary stated.` : "No 'not for' boundary stated.", "Say what people often ask for that this does not do. It saves everyone a conversation.");

  // AT010 service level and limits
  const slOk = cap.serviceLevel.trim().length >= 10 && cap.limits.trim().length >= 10;
  add("AT010", "Service level and limits", slOk ? "pass" : "warn", slOk ? "Both stated." : "Service level or limits are missing or too short.", "State response time, hours and the main limits in plain terms.");

  // AT011 stable needs service level
  const needsSla = cap.maturity === "stable" && cap.serviceLevel.trim().length < 10;
  add("AT011", "Stable needs a service level", needsSla ? "fail" : "pass", needsSla ? "A stable capability must state its service level." : cap.maturity === "stable" ? "Service level present." : "Not stable, so not required.", "Add a service level or mark the capability beta.");

  // AT012 acronyms
  const acr = unexplainedAcronyms(prose);
  add("AT012", "Acronyms explained", acr.length ? "warn" : "pass", acr.length ? `Unexplained: ${acr.join(", ")}.` : "No unexplained acronyms.", "Write the full name once, followed by the acronym in brackets, or avoid it.");

  // AT013 long sentences
  const long = sentences([cap.summary, cap.whatItDoes].join(" ")).filter((s) => words(s) > 30);
  add("AT013", "Sentence length", long.length ? "warn" : "pass", long.length ? `${long.length} sentence${long.length > 1 ? "s are" : " is"} longer than 30 words.` : "Sentences are short enough.", "Split long sentences.");

  // AT014 placeholders
  const ph = [cap.name, prose, ...cap.notFor].join(" ").match(PLACEHOLDER);
  add("AT014", "No placeholder text", ph ? "fail" : "pass", ph ? `Found placeholder text: "${ph[0]}".` : "No placeholder text.", "Replace it with real content.");

  // AT015 deprecation
  if (cap.maturity === "deprecated") {
    const rep = ctx.others.find((o) => o.id === cap.replacedBy);
    const ok = !!rep && rep.maturity !== "deprecated" && cap.replacedBy !== cap.id;
    add("AT015", "Deprecation has a replacement", ok ? "pass" : "fail", ok ? `Replaced by ${rep!.name}.` : "A deprecated capability must name a different, non-deprecated replacement.", "Choose the capability people should use instead.");
  } else {
    add("AT015", "Deprecation has a replacement", cap.replacedBy ? "fail" : "pass", cap.replacedBy ? "A replacement is set but the capability is not deprecated." : "Not deprecated.", "Clear the replacement, or mark the capability deprecated.");
  }
  return out;
}

export const hasFailures = (checks: Check[]) => checks.some((c) => c.status === "fail");
export const summarize = (checks: Check[]) => ({
  pass: checks.filter((c) => c.status === "pass").length,
  warn: checks.filter((c) => c.status === "warn").length,
  fail: checks.filter((c) => c.status === "fail").length,
});
