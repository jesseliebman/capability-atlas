import type { WidgetId } from "./types";

export interface InputSpec {
  id: string;
  label: string;
  kind: "number" | "select";
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
  default: string;
  hint?: string;
}
export type WidgetOutcome =
  | { ok: true; outputs: { label: string; value: string }[]; steps: string[] }
  | { ok: false; errors: Record<string, string> };
export interface WidgetSpec {
  id: WidgetId;
  title: string;
  blurb: string;
  inputs: InputSpec[];
  run(values: Record<string, string>): WidgetOutcome;
}

/** Parses a whole number from text. Returns null for blank, fractional or non-numeric input. */
export function parseInteger(text: string | undefined): number | null {
  if (text === undefined || !/^\s*-?\d+\s*$/.test(text)) return null;
  return Number(text);
}

function integerError(spec: InputSpec, text: string | undefined): [number, null] | [null, string] {
  const n = parseInteger(text);
  if (n === null) return [null, `${spec.label}: enter a whole number.`];
  if (spec.min !== undefined && n < spec.min) return [null, `${spec.label}: must be ${spec.min} or more.`];
  if (spec.max !== undefined && n > spec.max) return [null, `${spec.label}: must be ${spec.max} or less.`];
  return [n, null];
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// ---------- Delivery estimate ----------
const ZONE_LEAD: Record<string, number> = { Metro: 0, Suburban: 1, Rural: 2 };
export const CUTOFF_HOUR = 14;
export const EXPEDITED_FEE = 6;

const deliveryInputs: InputSpec[] = [
  { id: "zone", label: "Delivery zone", kind: "select", options: Object.keys(ZONE_LEAD).map((z) => ({ value: z, label: z })), default: "Metro" },
  { id: "day", label: "Order day", kind: "select", options: DAYS.map((d, i) => ({ value: String(i), label: d })), default: "2" },
  { id: "hour", label: "Order hour (0 to 23, store time)", kind: "number", min: 0, max: 23, default: "10", hint: `Orders placed at ${CUTOFF_HOUR}:00 or later count as the next day.` },
  { id: "expedited", label: "Expedited", kind: "select", options: [{ value: "no", label: "No" }, { value: "yes", label: `Yes (adds $${EXPEDITED_FEE})` }], default: "no" },
];

export function estimateDelivery(v: Record<string, string>): WidgetOutcome {
  const errors: Record<string, string> = {};
  const zone = v.zone ?? "";
  if (!(zone in ZONE_LEAD)) errors.zone = "Delivery zone: choose Metro, Suburban or Rural.";
  const day = parseInteger(v.day);
  if (day === null || day < 0 || day > 6) errors.day = "Order day: choose a day of the week.";
  const [hour, hourErr] = integerError(deliveryInputs[2]!, v.hour);
  if (hourErr) errors.hour = hourErr;
  const expedited = v.expedited === "yes";
  if (v.expedited !== "yes" && v.expedited !== "no") errors.expedited = "Expedited: choose Yes or No.";
  if (expedited && zone === "Rural") errors.expedited = "Expedited is not offered in Rural zones.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const steps: string[] = [];
  let days = ZONE_LEAD[zone]!;
  steps.push(`${zone} zone takes ${days} day${days === 1 ? "" : "s"} to deliver.`);
  if (hour! >= CUTOFF_HOUR) {
    days += 1;
    steps.push(`Ordered at ${hour}:00, which is at or after the ${CUTOFF_HOUR}:00 cut-off, so add 1 day.`);
  } else steps.push(`Ordered at ${hour}:00, before the ${CUTOFF_HOUR}:00 cut-off, so no extra day.`);
  if (expedited) {
    if (days >= 1) {
      days -= 1;
      steps.push("Expedited removes 1 day.");
    } else steps.push("Expedited cannot make a same-day delivery any faster.");
  }
  let target = (day! + days) % 7;
  if (target === 6) {
    days += 1;
    target = 0;
    steps.push("Sunday has no deliveries, so move to Monday.");
  }
  const outputs = [
    { label: "Delivery day", value: DAYS[target]! },
    { label: "Days after ordering", value: String(days) },
    { label: "Expedited fee", value: expedited ? `$${EXPEDITED_FEE}` : "None" },
  ];
  return { ok: true, outputs, steps };
}

// ---------- Rate limit ----------
export const TIERS = [
  { name: "Starter", perMinute: 60, burst: 10 },
  { name: "Standard", perMinute: 600, burst: 50 },
  { name: "Scale", perMinute: 6000, burst: 200 },
] as const;
const rateInputs: InputSpec[] = [
  { id: "rpm", label: "Requests per minute", kind: "number", min: 1, max: 100000, default: "250" },
  { id: "burst", label: "Largest burst (requests at once)", kind: "number", min: 1, max: 1000, default: "30" },
];

export function planRateLimit(v: Record<string, string>): WidgetOutcome {
  const errors: Record<string, string> = {};
  const [rpm, e1] = integerError(rateInputs[0]!, v.rpm);
  const [burst, e2] = integerError(rateInputs[1]!, v.burst);
  if (e1) errors.rpm = e1;
  if (e2) errors.burst = e2;
  if (Object.keys(errors).length) return { ok: false, errors };
  const tier = TIERS.find((t) => rpm! <= t.perMinute);
  if (!tier) {
    return {
      ok: true,
      outputs: [{ label: "Tier", value: "Custom" }, { label: "Headroom", value: "Not applicable" }, { label: "Burst", value: "To be agreed" }],
      steps: [`${rpm} per minute is above the largest standard tier (${TIERS[2].perMinute}), so the team agrees limits with you directly.`],
    };
  }
  const headroom = Math.round(((tier.perMinute - rpm!) / tier.perMinute) * 100);
  const burstOk = burst! <= tier.burst;
  return {
    ok: true,
    outputs: [
      { label: "Tier", value: tier.name },
      { label: "Headroom", value: `${headroom}% below the ${tier.perMinute} per minute limit` },
      { label: "Burst", value: burstOk ? `Within the cap of ${tier.burst}` : `Over the cap of ${tier.burst}; extra requests wait` },
    ],
    steps: [
      `The smallest tier that fits ${rpm} per minute is ${tier.name} (up to ${tier.perMinute}).`,
      `Headroom is (${tier.perMinute} - ${rpm}) / ${tier.perMinute} = ${headroom}%.`,
      `${tier.name} allows bursts of ${tier.burst}; yours is ${burst}.`,
    ],
  };
}

// ---------- Rollout ----------
export const COHORT = Array.from({ length: 20 }, (_, i) => `user-${String(i + 1).padStart(2, "0")}`);
const rolloutInputs: InputSpec[] = [{ id: "percent", label: "Rollout percentage", kind: "number", min: 0, max: 100, default: "30", hint: "Each sample user is placed in a bucket from 0 to 99 and included if their bucket is below the percentage." }];

/** FNV-1a hash of a string to an unsigned 32-bit integer. Stable across runs and machines. */
export function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
export const bucket = (id: string) => fnv1a(`flag:${id}`) % 100;

export function simulateRollout(v: Record<string, string>): WidgetOutcome {
  const [pct, err] = integerError(rolloutInputs[0]!, v.percent);
  if (err) return { ok: false, errors: { percent: err } };
  const included = COHORT.filter((id) => bucket(id) < pct!);
  return {
    ok: true,
    outputs: [
      { label: "Included", value: `${included.length} of ${COHORT.length} sample users` },
      { label: "Who", value: included.length ? included.join(", ") : "No one" },
    ],
    steps: [`Each user's bucket is a fixed number from 0 to 99 (computed from their ID), so the same user always gets the same answer.`, `Users with a bucket below ${pct} are included. Raising the percentage only ever adds users.`],
  };
}

export const WIDGETS: Record<WidgetId, WidgetSpec> = {
  "delivery-estimate": { id: "delivery-estimate", title: "Delivery day estimator", blurb: "Try the rules this capability applies.", inputs: deliveryInputs, run: estimateDelivery },
  "rate-limit": { id: "rate-limit", title: "Rate limit planner", blurb: "See which tier your traffic fits.", inputs: rateInputs, run: planRateLimit },
  rollout: { id: "rollout", title: "Rollout simulator", blurb: "See who a percentage rollout includes.", inputs: rolloutInputs, run: simulateRollout },
};

export const defaultValues = (w: WidgetSpec) => Object.fromEntries(w.inputs.map((i) => [i.id, i.default]));
