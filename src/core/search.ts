import { AUDIENCES, DOMAINS, MATURITIES, type Audience, type Capability, type Domain, type Maturity } from "./types";
import { isStale, TODAY } from "./validate";

export interface Filters {
  domain: Domain[];
  maturity: Maturity[];
  audience: Audience[];
}
export const noFilters = (): Filters => ({ domain: [], maturity: [], audience: [] });

const tokens = (q: string) => q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Score a capability against one query term. Name and alias beat summary, which beats the body. 0 means no match. */
function termScore(c: Capability, t: string): number {
  const name = c.name.toLowerCase();
  let s = 0;
  if (name === t) s = Math.max(s, 100);
  if (tokens(c.name).includes(t)) s = Math.max(s, 40);
  else if (name.includes(t)) s = Math.max(s, 30);
  if (c.aliases.some((a) => a.toLowerCase().includes(t))) s = Math.max(s, 35);
  if (c.domain.toLowerCase() === t) s = Math.max(s, 8);
  if (c.summary.toLowerCase().includes(t)) s = Math.max(s, 10);
  if ([c.whatItDoes, ...c.howToEngage, ...c.notFor, c.owner, c.serviceLevel, c.limits].join(" ").toLowerCase().includes(t)) s = Math.max(s, 5);
  return s;
}

/** Every term must match somewhere (AND). Results are ordered by score, then name. An empty query returns everything by name. */
export function search(caps: Capability[], query: string): Capability[] {
  const ts = tokens(query);
  if (!ts.length) return [...caps].sort((a, b) => a.name.localeCompare(b.name));
  return caps
    .map((c) => {
      const scores = ts.map((t) => termScore(c, t));
      return { c, score: scores.every((x) => x > 0) ? scores.reduce((a, b) => a + b, 0) : 0 };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name))
    .map((x) => x.c);
}

/** Within a facet, values are OR; across facets, AND. `skip` leaves one facet out (used to compute its counts). */
export function applyFilters(caps: Capability[], f: Filters, skip?: keyof Filters): Capability[] {
  return caps.filter(
    (c) =>
      (skip === "domain" || !f.domain.length || f.domain.includes(c.domain)) &&
      (skip === "maturity" || !f.maturity.length || f.maturity.includes(c.maturity)) &&
      (skip === "audience" || !f.audience.length || c.audience.some((a) => f.audience.includes(a))),
  );
}

export const find = (caps: Capability[], query: string, f: Filters) => applyFilters(search(caps, query), f);

export interface FacetCounts {
  domain: Record<Domain, number>;
  maturity: Record<Maturity, number>;
  audience: Record<Audience, number>;
}

/** Count for each option = how many results you would get by choosing it, given the other active filters and the search text. */
export function facetCounts(caps: Capability[], query: string, f: Filters): FacetCounts {
  const matched = search(caps, query);
  const count = <T extends string>(key: keyof Filters, values: readonly T[], has: (c: Capability, v: T) => boolean) =>
    Object.fromEntries(values.map((v) => [v, applyFilters(matched, f, key).filter((c) => has(c, v)).length])) as Record<T, number>;
  return {
    domain: count("domain", DOMAINS, (c, v) => c.domain === v),
    maturity: count("maturity", MATURITIES, (c, v) => c.maturity === v),
    audience: count("audience", AUDIENCES, (c, v) => c.audience.includes(v)),
  };
}

export interface Gaps {
  domainsWithoutStable: Domain[];
  stale: Capability[];
  deprecatedWithoutReplacement: Capability[];
}

/** What is missing or out of date. Takes published capabilities only. */
export function gaps(caps: Capability[], today = TODAY): Gaps {
  return {
    domainsWithoutStable: DOMAINS.filter((d) => !caps.some((c) => c.domain === d && c.maturity === "stable")),
    stale: caps.filter((c) => c.maturity !== "deprecated" && isStale(c, today)).sort((a, b) => a.lastReviewed.localeCompare(b.lastReviewed)),
    deprecatedWithoutReplacement: caps.filter((c) => c.maturity === "deprecated" && !caps.some((r) => r.id === c.replacedBy && r.maturity !== "deprecated")),
  };
}
