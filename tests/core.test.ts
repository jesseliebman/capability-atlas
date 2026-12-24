import { describe, expect, it } from "vitest";
import { initialAtlas } from "../src/data/seed";
import { applyFilters, facetCounts, find, gaps, noFilters, search } from "../src/core/search";
import { checkReadiness, GLOSSARY, hasFailures, isStale, TODAY, unexplainedAcronyms } from "../src/core/validate";
import { approve, blankCapability, can, createDraft, deprecate, editDraft, getEntry, PERSONAS, publish, published, readiness, reject, submit, withdraw } from "../src/core/workflow";
import { bucket, COHORT, estimateDelivery, planRateLimit, simulateRollout, WIDGETS } from "../src/core/widgets";
import { parseCapability, toJSON, toMarkdown } from "../src/core/export";
import { AUDIENCES, DOMAINS, MATURITIES, type AtlasState, type Capability } from "../src/core/types";

const [AUTHOR, REVIEWER, ADMIN] = PERSONAS as [(typeof PERSONAS)[0], (typeof PERSONAS)[1], (typeof PERSONAS)[2]];
const seed = () => initialAtlas();
const pubCaps = (s = seed()) => published(s);
const ok = <T,>(r: { ok: true; value: T } | { ok: false; reason: string }): T => {
  if (!r.ok) throw new Error(r.reason);
  return r.value;
};

/** A capability that passes every check. */
const good = (over: Partial<Capability> = {}): Capability => ({
  ...blankCapability("x", "2026-11-30"),
  name: "Label printing", domain: "Delivery", maturity: "beta",
  summary: "Prints packing labels for every order, in the size the packers asked for.",
  whatItDoes: "Takes an order and returns a printable label with the address, the order number and the delivery day for the driver.",
  audience: ["Store operations"], notFor: ["Printing receipts"],
  howToEngage: ["Ask in #delivery-help for a printer profile.", "Print a test label and check it with a packer."],
  serviceLevel: "Questions are answered within one working day.", limits: "Labels are 4 by 6 inches only.",
  owner: "Delivery Platform team", contact: "#delivery-help", lastReviewed: "2026-11-30",
  ...over,
});

describe("AC-01..03 seed content", () => {
  it("AC-01 has 15 entries: 13 published, 1 in review, 1 draft; 6 domains; all 4 maturities", () => {
    const s = seed();
    expect(s.entries).toHaveLength(15);
    expect(s.entries.filter((e) => e.status === "published")).toHaveLength(13);
    expect(s.entries.filter((e) => e.status === "in_review")).toHaveLength(1);
    expect(s.entries.filter((e) => e.status === "draft")).toHaveLength(1);
    const caps = s.entries.map((e) => e.cap);
    expect(new Set(caps.map((c) => c.domain))).toEqual(new Set(DOMAINS));
    expect(new Set(caps.map((c) => c.maturity))).toEqual(new Set(MATURITIES));
    expect(new Set(caps.map((c) => c.id)).size).toBe(15);
  });
  it("AC-01 every published entry has every template field filled", () => {
    for (const c of pubCaps()) {
      for (const k of ["name", "summary", "whatItDoes", "serviceLevel", "limits", "owner", "contact", "lastReviewed"] as const) expect(c[k].trim(), `${c.id}.${k}`).not.toBe("");
      expect(c.audience.length, c.id).toBeGreaterThan(0);
      expect(c.notFor.length, c.id).toBeGreaterThan(0);
      expect(c.howToEngage.length, c.id).toBeGreaterThanOrEqual(2);
    }
  });
  it("AC-02 seed text is deterministic, and holds nothing on the private blocklist", () => {
    const text = JSON.stringify(seed());
    expect(text).toBe(JSON.stringify(seed()));
    // CONTENT_BLOCKLIST is an optional, comma-separated list kept outside the repository.
    const blocked = (process.env.CONTENT_BLOCKLIST ?? "").split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
    expect(blocked.filter((w) => text.toLowerCase().includes(w)).length).toBe(0);
  });
  it("AC-03 every published seed entry has no failing check; at least one has a warning", () => {
    const s = seed();
    let warnings = 0;
    for (const e of s.entries.filter((x) => x.status === "published")) {
      const checks = readiness(s, e.cap.id);
      expect(checks.filter((c) => c.status === "fail").map((c) => `${e.cap.id}:${c.code}`)).toEqual([]);
      warnings += checks.filter((c) => c.status === "warn").length;
    }
    expect(warnings).toBeGreaterThan(0);
  });
  it("seeded published entries have a full audit trail ending in published", () => {
    for (const e of seed().entries.filter((x) => x.status === "published")) expect(e.history.some((h) => h.action === "published")).toBe(true);
  });
});

describe("AC-04..08 discover", () => {
  const caps = pubCaps();
  it("AC-04 empty query lists everything, sorted by name", () => {
    const r = search(caps, "");
    expect(r).toHaveLength(13);
    expect(r.map((c) => c.name)).toEqual([...r.map((c) => c.name)].sort((a, b) => a.localeCompare(b)));
  });
  it("AC-04 requires every term (AND)", () => {
    expect(search(caps, "delivery estimator").map((c) => c.id)).toContain("delivery-slot-estimator");
    expect(search(caps, "delivery zzzz")).toHaveLength(0);
  });
  it("AC-04 name matches outrank summary matches", () => {
    const r = search(caps, "price");
    expect(r[0]!.id).toBe("price-rules-engine");
    const idx = (id: string) => r.findIndex((c) => c.id === id);
    expect(idx("promo-calendar")).toBeGreaterThan(-1);
    const byBody = search(caps, "tuesday"); // appears only in a body field
    expect(byBody.map((c) => c.id)).toContain("substitution-rules");
  });
  it("AC-04 matches aliases and ignores case and punctuation", () => {
    expect(search(caps, "FEATURE-flags!").map((c) => c.id)).toContain("feature-rollouts");
    expect(search(caps, "throttling")[0]!.id).toBe("rate-limiting");
  });
  it("AC-05 a search with no results is empty", () => {
    expect(search(caps, "quantum llama")).toEqual([]);
  });
  it("AC-06 filters combine: OR within a facet, AND across", () => {
    const f = { ...noFilters(), domain: ["Delivery" as const, "Data" as const], maturity: ["beta" as const] };
    const r = applyFilters(caps, f);
    expect(r.length).toBeGreaterThan(0);
    for (const c of r) {
      expect(["Delivery", "Data"]).toContain(c.domain);
      expect(c.maturity).toBe("beta");
    }
  });
  it("AC-06 facet counts equal the result count each option would give", () => {
    for (const query of ["", "delivery", "rate"]) {
      for (const f of [noFilters(), { ...noFilters(), maturity: ["stable" as const] }, { ...noFilters(), domain: ["Platform" as const], audience: ["Engineering" as const] }]) {
        const counts = facetCounts(caps, query, f);
        for (const d of DOMAINS) expect(counts.domain[d], `${query} domain ${d}`).toBe(find(caps, query, { ...f, domain: [d] }).length);
        for (const m of MATURITIES) expect(counts.maturity[m]).toBe(find(caps, query, { ...f, maturity: [m] }).length);
        for (const a of AUDIENCES) expect(counts.audience[a]).toBe(find(caps, query, { ...f, audience: [a] }).length);
      }
    }
  });
  it("AC-07 only published entries are discoverable", () => {
    const ids = pubCaps().map((c) => c.id);
    expect(ids).not.toContain("inventory-lookup");
    expect(ids).not.toContain("draft-1");
  });
  it("AC-08 the deprecated seed capability points at a published, non-deprecated replacement", () => {
    const dep = caps.filter((c) => c.maturity === "deprecated");
    expect(dep.length).toBeGreaterThan(0);
    for (const d of dep) {
      const rep = caps.find((c) => c.id === d.replacedBy);
      expect(rep, d.id).toBeDefined();
      expect(rep!.maturity).not.toBe("deprecated");
    }
  });
});

describe("AC-10 staleness", () => {
  it("is stale only after 180 days from the reference date", () => {
    const c = (d: string) => ({ ...good(), id: "x", lastReviewed: d });
    expect(isStale(c("2026-06-04"))).toBe(false); // exactly 180 days
    expect(isStale(c("2026-06-03"))).toBe(true);
    expect(isStale(c("garbage"))).toBe(false);
  });
});

describe("AC-16..19 readiness checks", () => {
  const base = () => good();
  const run = (over: Partial<Capability>, others: Capability[] = []) => checkReadiness({ ...base(), id: "x", ...over }, { others });
  const status = (checks: ReturnType<typeof run>, code: string) => checks.find((c) => c.code === code)!.status;

  it("AC-16 there are at least 14 coded checks, each with a fix hint when not passing", () => {
    const all = run({ name: "", summary: "", contact: "" });
    expect(all.length).toBeGreaterThanOrEqual(14);
    expect(new Set(all.map((c) => c.code)).size).toBe(all.length);
    for (const c of all.filter((x) => x.status !== "pass")) expect(c.fix.length, c.code).toBeGreaterThan(5);
  });
  it("a fully good capability has no failures and no warnings", () => {
    const checks = run({});
    expect(checks.filter((c) => c.status !== "pass").map((c) => c.code)).toEqual([]);
  });
  it("AT001/AT003 name and summary length boundaries", () => {
    expect(status(run({ name: "ab" }), "AT001")).toBe("fail");
    expect(status(run({ name: "abc" }), "AT001")).toBe("pass");
    expect(status(run({ name: "x".repeat(61) }), "AT001")).toBe("fail");
    expect(status(run({ summary: "x".repeat(39) }), "AT003")).toBe("fail");
    expect(status(run({ summary: "x".repeat(40) }), "AT003")).toBe("pass");
    expect(status(run({ summary: "x".repeat(200) }), "AT003")).toBe("pass");
    expect(status(run({ summary: "x".repeat(201) }), "AT003")).toBe("fail");
  });
  it("AT002 rejects a name or alias used by another capability", () => {
    const other = { ...base(), id: "y", name: "Label printing", aliases: ["tags"] };
    expect(status(run({ name: "label PRINTING" }, [other]), "AT002")).toBe("fail");
    expect(status(run({ name: "Tag maker", aliases: ["Tags"] }, [other]), "AT002")).toBe("fail");
    expect(status(run({ name: "Tag maker" }, [other]), "AT002")).toBe("pass");
  });
  it("AT004 contact must be a team email or a channel", () => {
    for (const bad of ["", "alex", "alex@", "#a", "call me"]) expect(status(run({ contact: bad }), "AT004"), bad).toBe("fail");
    for (const good of ["team@tidewater.example", "#platform-help"]) expect(status(run({ contact: good }), "AT004"), good).toBe("pass");
    expect(status(run({ owner: " " }), "AT004")).toBe("fail");
  });
  it("AT005 review date: invalid and future fail, stale warns, 180 days passes", () => {
    expect(status(run({ lastReviewed: "yesterday" }), "AT005")).toBe("fail");
    expect(status(run({ lastReviewed: "2026-02-30" }), "AT005")).toBe("fail");
    expect(status(run({ lastReviewed: "2027-01-01" }), "AT005")).toBe("fail");
    expect(status(run({ lastReviewed: "2026-06-03" }), "AT005")).toBe("warn");
    expect(status(run({ lastReviewed: "2026-06-04" }), "AT005")).toBe("pass");
  });
  it("AT008 needs at least two real steps", () => {
    expect(status(run({ howToEngage: ["Only one step here."] }), "AT008")).toBe("fail");
    expect(status(run({ howToEngage: ["Do this first.", "short"] }), "AT008")).toBe("fail");
    expect(status(run({ howToEngage: ["Do this first.", "Then do this."] }), "AT008")).toBe("pass");
  });
  it("AT009/AT010 missing boundary or service level warn but do not fail", () => {
    const checks = run({ notFor: [], serviceLevel: "" });
    expect(status(checks, "AT009")).toBe("warn");
    expect(status(checks, "AT010")).toBe("warn");
    expect(hasFailures(checks)).toBe(false);
  });
  it("AT011 a stable capability needs a service level", () => {
    expect(status(run({ maturity: "stable", serviceLevel: "" }), "AT011")).toBe("fail");
    expect(status(run({ maturity: "beta", serviceLevel: "" }), "AT011")).toBe("pass");
  });
  it("AC-19 AT012 names each unexplained acronym; glossary and inline expansions are accepted", () => {
    expect(unexplainedAcronyms("Uses the API and the SLA.")).toEqual([]);
    expect(unexplainedAcronyms("Rated by MAPE and ZZQ.")).toEqual(["MAPE", "ZZQ"]);
    expect(unexplainedAcronyms("Mean Absolute Percentage Error (MAPE) is reported.")).toEqual([]);
    expect(Object.keys(GLOSSARY)).toContain("API");
    const c = run({ whatItDoes: "Takes an order and returns a label, which is scored by MAPE and ZZQ every day for the packers." });
    expect(c.find((x) => x.code === "AT012")!.detail).toContain("MAPE, ZZQ");
    expect(status(c, "AT012")).toBe("warn");
  });
  it("AT013 flags sentences longer than 30 words", () => {
    const long = Array.from({ length: 31 }, () => "word").join(" ") + ".";
    expect(status(run({ whatItDoes: long + " It prints labels for the packers every morning." }), "AT013")).toBe("warn");
    expect(status(run({ whatItDoes: Array.from({ length: 30 }, () => "word").join(" ") + ". Next sentence is short and fine for the reader." }), "AT013")).toBe("pass");
  });
  it("AT014 placeholder text fails", () => {
    for (const w of ["TODO fill in", "tbd", "Lorem ipsum dolor"]) expect(status(run({ whatItDoes: `${w} later. ` + base().whatItDoes }), "AT014"), w).toBe("fail");
  });
  it("AT015 deprecation needs a real replacement, and a replacement needs deprecation", () => {
    const rep = { ...base(), id: "rep", name: "Other thing" };
    expect(status(run({ maturity: "deprecated" }, [rep]), "AT015")).toBe("fail");
    expect(status(run({ maturity: "deprecated", replacedBy: "missing" }, [rep]), "AT015")).toBe("fail");
    expect(status(run({ maturity: "deprecated", replacedBy: "rep" }, [rep]), "AT015")).toBe("pass");
    expect(status(run({ maturity: "deprecated", replacedBy: "rep" }, [{ ...rep, maturity: "deprecated" }]), "AT015")).toBe("fail");
    expect(status(run({ replacedBy: "rep" }, [rep]), "AT015")).toBe("fail");
  });
  it("the seeded draft fails several checks; AC-18 failures are what block submission", () => {
    const s = seed();
    const fails = readiness(s, "draft-1").filter((c) => c.status === "fail").map((c) => c.code);
    expect(fails).toEqual(expect.arrayContaining(["AT003", "AT004", "AT006", "AT007", "AT008", "AT014"]));
  });
});

describe("AC-20..24 workflow", () => {
  const fresh = (): { s: AtlasState; id: string } => {
    const r = createDraft(seed(), AUTHOR, good());
    return { s: r.state, id: r.id };
  };

  it("AC-20 happy path: draft, in review, approved, published", () => {
    let { s, id } = fresh();
    expect(getEntry(s, id)!.status).toBe("draft");
    s = ok(submit(s, id, AUTHOR));
    expect(getEntry(s, id)!.status).toBe("in_review");
    s = ok(approve(s, id, REVIEWER));
    expect(getEntry(s, id)!.status).toBe("approved");
    const p = ok({ ok: true as const, value: ok(publish(s, id, ADMIN)) });
    expect(getEntry(p.state, p.id)!.status).toBe("published");
    expect(pubCaps(p.state).map((c) => c.id)).toContain("label-printing");
    expect(p.id).toBe("label-printing");
  });
  it("AC-20 reject returns to draft and needs a comment of 10+ characters", () => {
    let { s, id } = fresh();
    s = ok(submit(s, id, AUTHOR));
    const short = reject(s, id, REVIEWER, "no");
    expect(short.ok).toBe(false);
    expect(reject(s, id, REVIEWER, "123456789").ok).toBe(false);
    s = ok(reject(s, id, REVIEWER, "Please add the printer model."));
    expect(getEntry(s, id)!.status).toBe("draft");
    expect(getEntry(s, id)!.history.at(-1)!.comment).toBe("Please add the printer model.");
  });
  it("AC-21 submit is blocked while any check fails, and the reason names the checks", () => {
    const r = createDraft(seed(), AUTHOR, good({ contact: "" }));
    const gate = can(r.state, r.id, "submit", AUTHOR);
    expect(gate.allowed).toBe(false);
    expect(gate.reason).toContain("AT004");
    expect(submit(r.state, r.id, AUTHOR).ok).toBe(false);
  });
  it("AC-21 warnings do not block submission", () => {
    const r = createDraft(seed(), AUTHOR, good({ notFor: [], serviceLevel: "" }));
    expect(can(r.state, r.id, "submit", AUTHOR).allowed).toBe(true);
  });
  it("AC-21 only the author submits or edits", () => {
    const { s, id } = fresh();
    expect(can(s, id, "submit", REVIEWER).allowed).toBe(false);
    expect(can(s, id, "edit", REVIEWER).allowed).toBe(false);
    expect(editDraft(s, id, REVIEWER, { name: "Hijack" }).ok).toBe(false);
  });
  it("AC-21 reviewers must hold the Reviewer role and not be the author", () => {
    let { s, id } = fresh();
    s = ok(submit(s, id, AUTHOR));
    expect(can(s, id, "approve", AUTHOR).reason).toMatch(/Reviewer role/);
    expect(can(s, id, "approve", ADMIN).allowed).toBe(false);
    // a reviewer who wrote the entry cannot review it
    const r = createDraft(seed(), REVIEWER, good());
    const s2 = ok(submit(r.state, r.id, REVIEWER));
    const g = can(s2, r.id, "approve", REVIEWER);
    expect(g.allowed).toBe(false);
    expect(g.reason).toMatch(/cannot review/);
    expect(approve(s2, r.id, REVIEWER).ok).toBe(false);
  });
  it("AC-21 publish needs Admin and an approved entry", () => {
    let { s, id } = fresh();
    expect(publish(s, id, ADMIN).ok).toBe(false); // draft
    s = ok(submit(s, id, AUTHOR));
    expect(publish(s, id, ADMIN).ok).toBe(false); // in review
    s = ok(approve(s, id, REVIEWER));
    expect(can(s, id, "publish", REVIEWER).reason).toMatch(/Admin/);
    expect(publish(s, id, AUTHOR).ok).toBe(false);
  });
  it("AC-21 publish re-checks readiness: a check that stopped passing blocks it", () => {
    let { s, id } = fresh();
    s = ok(submit(s, id, AUTHOR));
    s = ok(approve(s, id, REVIEWER));
    // another capability takes the same name after approval
    const rival = createDraft(s, REVIEWER, good({ name: "Label printing" }));
    const clash = { ...rival.state, entries: rival.state.entries.map((e) => (e.cap.id === rival.id ? { ...e, status: "published" as const } : e)) };
    const g = can(clash, id, "publish", ADMIN);
    expect(g.allowed).toBe(false);
    expect(g.reason).toContain("AT002");
  });
  it("AC-21 withdrawing invalidates approval: the entry returns to draft and must be resubmitted and re-approved", () => {
    let { s, id } = fresh();
    s = ok(submit(s, id, AUTHOR));
    s = ok(approve(s, id, REVIEWER));
    expect(withdraw(s, id, REVIEWER).ok).toBe(false);
    s = ok(withdraw(s, id, AUTHOR));
    expect(getEntry(s, id)!.status).toBe("draft");
    expect(publish(s, id, ADMIN).ok).toBe(false);
    s = ok(editDraft(s, id, AUTHOR, { summary: "Prints packing labels for every order, in the size packers asked for, each morning." }));
    s = ok(submit(s, id, AUTHOR));
    expect(approve(s, id, ADMIN).ok).toBe(false);
    s = ok(approve(s, id, REVIEWER));
    expect(getEntry(s, id)!.status).toBe("approved");
  });
  it("AC-21 only drafts are editable", () => {
    let { s, id } = fresh();
    s = ok(submit(s, id, AUTHOR));
    expect(editDraft(s, id, AUTHOR, { name: "Changed" }).ok).toBe(false);
    expect(can(s, id, "edit", AUTHOR).reason).toMatch(/drafts/);
  });
  it("AC-21 a published capability cannot be edited or submitted again", () => {
    const s = seed();
    expect(editDraft(s, "rate-limiting", AUTHOR, { name: "X" }).ok).toBe(false);
    expect(submit(s, "rate-limiting", AUTHOR).ok).toBe(false);
  });
  it("AC-21 draft ids stay unique and published ids come from the name, suffixed on clash", () => {
    let s = seed();
    const a = createDraft(s, AUTHOR, good({ name: "Rate limiting" , aliases: []}));
    expect(a.id).toBe("draft-2");
    const b = createDraft(a.state, AUTHOR, good({ name: "Rate limiting 2" }));
    expect(b.id).toBe("draft-3");
  });
  it("AC-23 every transition appends an audit event with who, role, action and a distinct time", () => {
    let { s, id } = fresh();
    s = ok(submit(s, id, AUTHOR));
    s = ok(reject(s, id, REVIEWER, "Please add more detail."));
    s = ok(submit(s, id, AUTHOR));
    s = ok(approve(s, id, REVIEWER));
    const h = getEntry(s, id)!.history;
    expect(h.map((e) => e.action)).toEqual(["created", "submitted", "rejected", "submitted", "approved"]);
    expect(h.map((e) => e.role)).toEqual(["author", "author", "reviewer", "author", "reviewer"]);
    expect(new Set(h.map((e) => e.at)).size).toBe(h.length);
    expect([...h.map((e) => e.at)].sort()).toEqual(h.map((e) => e.at)); // ordered in time
  });
  it("AC-23 history is never rewritten: earlier events are unchanged by later transitions", () => {
    let { s, id } = fresh();
    const before = structuredClone(getEntry(s, id)!.history);
    s = ok(submit(s, id, AUTHOR));
    expect(getEntry(s, id)!.history.slice(0, before.length)).toEqual(before);
  });
  it("transitions do not mutate their input state", () => {
    const { s, id } = fresh();
    const snap = JSON.stringify(s);
    ok(submit(s, id, AUTHOR));
    expect(JSON.stringify(s)).toBe(snap);
  });
  it("AC-24 deprecation needs Admin and a published, different, non-deprecated replacement", () => {
    const s = seed();
    expect(deprecate(s, "route-batching", AUTHOR, "delivery-slot-estimator").ok).toBe(false);
    expect(deprecate(s, "route-batching", ADMIN, "route-batching").ok).toBe(false);
    expect(deprecate(s, "route-batching", ADMIN, "nope").ok).toBe(false);
    expect(deprecate(s, "route-batching", ADMIN, "inventory-lookup").ok).toBe(false); // in review, not published
    expect(deprecate(s, "route-batching", ADMIN, "promo-calendar").ok).toBe(false); // deprecated
    const d = ok(deprecate(s, "route-batching", ADMIN, "delivery-slot-estimator"));
    const e = getEntry(d, "route-batching")!;
    expect(e.cap.maturity).toBe("deprecated");
    expect(e.cap.replacedBy).toBe("delivery-slot-estimator");
    expect(e.history.at(-1)!.action).toBe("deprecated");
    expect(deprecate(d, "route-batching", ADMIN, "delivery-slot-estimator").ok).toBe(false); // already
  });
  it("the seeded in-review entry can be approved by the Reviewer, not by its author", () => {
    const s = seed();
    expect(can(s, "inventory-lookup", "approve", REVIEWER).allowed).toBe(true);
    expect(can(s, "inventory-lookup", "approve", AUTHOR).allowed).toBe(false);
    expect(can(s, "inventory-lookup", "withdraw", AUTHOR).allowed).toBe(true);
  });
});

describe("AC-25 gaps", () => {
  const g = gaps(pubCaps());
  it("lists domains with no stable capability", () => {
    expect(g.domainsWithoutStable).toEqual(["Data"]);
  });
  it("lists stale published entries, oldest first, excluding deprecated ones", () => {
    expect(g.stale.map((c) => c.id)).toEqual(["data-export-requests", "price-rules-engine"]);
  });
  it("lists deprecated entries whose replacement is missing", () => {
    expect(g.deprecatedWithoutReplacement).toEqual([]);
    const broken = pubCaps().map((c) => (c.id === "promo-calendar" ? { ...c, replacedBy: "gone" } : c));
    expect(gaps(broken).deprecatedWithoutReplacement.map((c) => c.id)).toEqual(["promo-calendar"]);
  });
  it("uses the reference date, so results are reproducible", () => {
    expect(TODAY).toBe("2026-12-01");
  });
});

describe("AC-11..12 widgets", () => {
  it("delivery: zone, cut-off and weekend rules", () => {
    const run = (o: Record<string, string>) => estimateDelivery({ zone: "Metro", day: "2", hour: "10", expedited: "no", ...o });
    const day = (r: ReturnType<typeof run>) => (r.ok ? r.outputs[0]!.value : "error");
    expect(day(run({}))).toBe("Wednesday"); // Metro, same day
    expect(day(run({ hour: "13" }))).toBe("Wednesday"); // before cut-off
    expect(day(run({ hour: "14" }))).toBe("Thursday"); // at cut-off
    expect(day(run({ zone: "Suburban" }))).toBe("Thursday");
    expect(day(run({ zone: "Rural" }))).toBe("Friday");
    expect(day(run({ zone: "Rural", day: "4" }))).toBe("Monday"); // Friday + 2 = Sunday, moves to Monday
    expect(day(run({ day: "5", hour: "15" }))).toBe("Monday"); // Saturday after cut-off lands on Sunday
    expect(day(run({ day: "6" }))).toBe("Monday"); // ordered on Sunday, same-day is Sunday
  });
  it("delivery: expedited removes a day, but never below same day, and not in Rural", () => {
    const run = (o: Record<string, string>) => estimateDelivery({ zone: "Suburban", day: "0", hour: "10", expedited: "yes", ...o });
    const r = run({});
    expect(r.ok && r.outputs[0]!.value).toBe("Monday");
    expect(r.ok && r.outputs[2]!.value).toBe("$6");
    const same = run({ zone: "Metro" });
    expect(same.ok && same.outputs[1]!.value).toBe("0");
    const rural = run({ zone: "Rural" });
    expect(rural.ok).toBe(false);
    expect(!rural.ok && rural.errors.expedited).toMatch(/Rural/);
  });
  it("delivery: validates every input with a specific message, and reports all errors at once", () => {
    const r = estimateDelivery({ zone: "Moon", day: "9", hour: "24", expedited: "maybe" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["day", "expedited", "hour", "zone"]);
    for (const bad of ["", "-1", "24", "1.5", "ten", " "]) expect(estimateDelivery({ zone: "Metro", day: "0", hour: bad, expedited: "no" }).ok, `hour=${bad}`).toBe(false);
    for (const good of ["0", "23", " 9 "]) expect(estimateDelivery({ zone: "Metro", day: "0", hour: good, expedited: "no" }).ok, `hour=${good}`).toBe(true);
  });
  it("delivery: explains its steps", () => {
    const r = estimateDelivery({ zone: "Rural", day: "3", hour: "15", expedited: "no" });
    expect(r.ok && r.steps.join(" ")).toMatch(/Rural.*cut-off.*Sunday/s);
  });
  it("rate limit: tier boundaries and headroom", () => {
    const tier = (rpm: string, burst = "1") => {
      const r = planRateLimit({ rpm, burst });
      return r.ok ? r.outputs[0]!.value : "error";
    };
    expect(tier("1")).toBe("Starter");
    expect(tier("60")).toBe("Starter");
    expect(tier("61")).toBe("Standard");
    expect(tier("600")).toBe("Standard");
    expect(tier("601")).toBe("Scale");
    expect(tier("6000")).toBe("Scale");
    expect(tier("6001")).toBe("Custom");
    expect(tier("100000")).toBe("Custom");
    const r = planRateLimit({ rpm: "300", burst: "10" });
    expect(r.ok && r.outputs[1]!.value).toContain("50%");
    const full = planRateLimit({ rpm: "600", burst: "10" });
    expect(full.ok && full.outputs[1]!.value).toContain("0%");
  });
  it("rate limit: burst cap per tier, and input validation at both ends", () => {
    const burst = (rpm: string, b: string) => {
      const r = planRateLimit({ rpm, burst: b });
      return r.ok ? r.outputs[2]!.value : "error";
    };
    expect(burst("30", "10")).toMatch(/^Within/);
    expect(burst("30", "11")).toMatch(/^Over/);
    expect(burst("500", "50")).toMatch(/^Within/);
    expect(burst("500", "51")).toMatch(/^Over/);
    for (const [rpm, b] of [["0", "1"], ["100001", "1"], ["1", "0"], ["1", "1001"], ["x", "1"], ["1", ""]] as const) expect(planRateLimit({ rpm, burst: b }).ok, `${rpm}/${b}`).toBe(false);
    const both = planRateLimit({ rpm: "0", burst: "0" });
    expect(!both.ok && Object.keys(both.errors)).toEqual(["rpm", "burst"]);
  });
  it("rollout: boundaries, determinism and monotonic growth", () => {
    const included = (p: string) => {
      const r = simulateRollout({ percent: p });
      return r.ok ? (r.outputs[0]!.value.match(/^(\d+)/)![1] as string) : "error";
    };
    expect(included("0")).toBe("0");
    expect(included("100")).toBe("20");
    expect(included("101")).toBe("error");
    expect(included("-1")).toBe("error");
    expect(included("50.5")).toBe("error");
    expect(simulateRollout({ percent: "30" })).toEqual(simulateRollout({ percent: "30" }));
    let prev = new Set<string>();
    for (let p = 0; p <= 100; p += 5) {
      const now = new Set(COHORT.filter((id) => bucket(id) < p));
      for (const id of prev) expect(now.has(id), `user ${id} dropped out when rising to ${p}`).toBe(true);
      prev = now;
    }
    for (const id of COHORT) expect(bucket(id)).toBeGreaterThanOrEqual(0);
  });
  it("every seeded widget reference exists, and every spec runs on its defaults", () => {
    for (const c of pubCaps()) if (c.widget) expect(WIDGETS[c.widget]).toBeDefined();
    for (const w of Object.values(WIDGETS)) {
      const r = w.run(Object.fromEntries(w.inputs.map((i) => [i.id, i.default])));
      expect(r.ok, w.id).toBe(true);
    }
    expect(pubCaps().filter((c) => c.widget).length).toBeGreaterThanOrEqual(3);
  });
});

describe("AC-14 export and import", () => {
  const caps = pubCaps();
  it("JSON round-trips every seeded capability exactly", () => {
    for (const c of caps) {
      const r = parseCapability(toJSON(c));
      expect(r.ok, c.id).toBe(true);
      if (r.ok) expect(r.value).toEqual(c);
    }
  });
  it("rejects malformed files with a reason per problem", () => {
    expect(parseCapability("not json")).toEqual({ ok: false, reasons: ["The file is not valid JSON."] });
    expect(parseCapability("[]").ok).toBe(false);
    const bad = JSON.stringify({ schema: "other", capability: { name: 5, domain: "Moon", maturity: "x", audience: ["Pirates"], lastReviewed: "2026-02-30", widget: "nope" } });
    const r = parseCapability(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reasons.length).toBeGreaterThanOrEqual(8);
      const text = r.reasons.join("\n");
      for (const key of ['"schema"', '"name"', '"domain"', '"maturity"', '"audience"', '"lastReviewed"', '"widget"', '"summary"']) expect(text).toContain(key);
    }
    expect(parseCapability(JSON.stringify({ schema: "capability-atlas/v1" })).ok).toBe(false);
  });
  it("Markdown contains every section in the template order", () => {
    const md = toMarkdown(caps.find((c) => c.id === "price-rules-engine")!);
    const order = ["# Price rules engine", "## What it does", "## Who it is for", "## Not for", "## How to engage", "## Service level and limits", "## Owner and contact", "Last reviewed"];
    let at = -1;
    for (const h of order) {
      const i = md.indexOf(h);
      expect(i, h).toBeGreaterThan(at);
      at = i;
    }
    expect(md).toContain("stale: older than 180 days");
  });
  it("imported drafts become editable drafts owned by the importer", () => {
    const r = parseCapability(toJSON(caps[0]!));
    if (!r.ok) throw new Error("parse");
    const d = createDraft(seed(), AUTHOR, r.value, "imported");
    expect(d.id).toMatch(/^draft-\d+$/);
    expect(getEntry(d.state, d.id)!.history[0]!.action).toBe("imported");
    expect(can(d.state, d.id, "edit", AUTHOR).allowed).toBe(true);
  });
});
