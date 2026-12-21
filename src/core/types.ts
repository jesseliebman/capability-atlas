export const DOMAINS = ["Ordering", "Delivery", "Pricing", "Customer", "Data", "Platform"] as const;
export type Domain = (typeof DOMAINS)[number];

export const MATURITIES = ["experimental", "beta", "stable", "deprecated"] as const;
export type Maturity = (typeof MATURITIES)[number];

export const AUDIENCES = ["Store operations", "Merchandising", "Customer care", "Analytics", "Engineering"] as const;
export type Audience = (typeof AUDIENCES)[number];

export type WidgetId = "delivery-estimate" | "rate-limit" | "rollout";

/** One capability, as a templated page. Every field here is a section of the template. */
export interface Capability {
  id: string;
  name: string;
  aliases: string[];
  domain: Domain;
  maturity: Maturity;
  summary: string;
  whatItDoes: string;
  audience: Audience[];
  notFor: string[];
  howToEngage: string[];
  serviceLevel: string;
  limits: string;
  owner: string;
  contact: string;
  /** ISO date (YYYY-MM-DD). */
  lastReviewed: string;
  replacedBy?: string;
  widget?: WidgetId;
}

export type Status = "draft" | "in_review" | "approved" | "published";
export type Role = "author" | "reviewer" | "admin";
export type Action = "created" | "edited" | "submitted" | "approved" | "rejected" | "withdrawn" | "published" | "deprecated" | "imported";

export interface AuditEvent {
  at: string;
  who: string;
  role: Role;
  action: Action;
  comment: string;
}

export interface Entry {
  cap: Capability;
  status: Status;
  /** Person who authored the entry. Reviewers must differ from this person. */
  author: string;
  history: AuditEvent[];
}

export interface Persona {
  role: Role;
  name: string;
}

export interface AtlasState {
  entries: Entry[];
  /** Simulated clock, ISO timestamp. Advances deterministically per action. */
  now: string;
}

export type CheckStatus = "pass" | "warn" | "fail";
export interface Check {
  code: string;
  label: string;
  status: CheckStatus;
  detail: string;
  fix: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; reason: string };
