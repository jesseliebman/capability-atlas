import { describe, expect, it } from "vitest";
import { arrived, coupon, decided, FACTS, fromAddress, toAddress, type Kept } from "../prototypes/menu/arrived";
import { GAP_QUESTION, reply, TRY } from "../prototypes/menu/ask";
import { ANSWERED, item } from "../prototypes/menu/content";
import { asText, record, RULES, useFor } from "../prototypes/menu/machine";

const got = (q: string, k?: Kept) => { const r = reply(q, k); return `${r.kind}: ${r.item?.id ?? "nothing"}`; };

describe("the question box", () => {
  it.each(["Did the coupon bring in sales?", "did the coupon work", "Does a coupon help sell more?", "Did coupons make a difference?"])("answers the leader's question, however it's put: %s", (q) => { expect(got(q)).toBe("answer: test"); expect(reply(q).headline).toBe(ANSWERED); });
  // Sharing words with that question isn't asking it, so these get the file and not the "yes".
  it.each(["Did the coupon hurt sales?", "Did the coupon not work?", "Will the coupon work again next year?", "Should we run the coupon again?", "Is there any proof the coupon worked?", "Can I trust the coupon test?", "What did the coupon test say?"])("never says yes to a different question: %s", (q) => expect(got(q)).toBe("look here: test"));
  it.each([
    ["Was the coupon profitable?", "gap: test", "only shows whether the coupon brought in sales"], ["How much did the coupon cost?", "gap: test", "only shows whether"], ["Why did the coupon work?", "gap: test", "only shows whether"],
    ["Did the second coupon bring in sales?", "gap: test", "only covers one coupon"], ["Did both coupons work?", "gap: test", "only covers one coupon"],
    ["What did customers say about the coupon?", "gap: survey", "didn't ask about the coupon"], ["Do customers like the coupon?", "gap: survey", "didn't ask about the coupon"],
    ["Did the coupon work in Ohio?", "no match: nothing", "only shows whether"], ["How many coupons were used?", "no match: nothing", "only shows whether"], ["Did the coupon work online?", "no match: nothing", "only shows whether"], ["Did the coupon work better than the TV ad?", "no match: nothing", "only shows whether"],
  ])("doesn't offer the coupon test for something it doesn't cover: %s", (q, want, why) => { for (const k of [{}, { count: true, coupon: false }]) { expect(got(q, k)).toBe(want); expect(reply(q, k).detail).toContain(why); expect(reply(q, k).headline).not.toContain("can help"); } });
  it("offers the new file for online sales with the coupon, once it has replaced the test", () => { const k = { count: true, coupon: true }; expect(got("Did the coupon work online?", k)).toBe("look here: test"); expect(got("Was the coupon profitable?", k)).toBe("gap: test"); expect(got("Did the coupon work in Ohio?", k)).toBe("no match: nothing"); });
  it.each([["How much profit did we make on sales?", "gap: report"], ["What did customers say about the TV ad?", "no match: nothing"]])("doesn't stretch the other files either: %s", (q, want) => expect(got(q)).toBe(want));
  it.each([
    ["Why do customers buy?", "look here: survey"], ["What do customers say?", "look here: survey"],
    ["How much will we sell next month?", "look here: forecast"], ["Did sales change yesterday?", "look here: dashboard"],
    ["What did each store sell last week?", "look here: report"], ["Which store sold the most?", "look here: report"],
  ])("points to the thing that can help: %s", (q, want) => expect(got(q)).toBe(want));
  it.each([
    ["Did the TV ad bring in sales?", "gap: test"], ["Did the new website help?", "gap: test"], ["How much did we sell online?", "gap: report"],
    ["Why are sales up?", "gap: dashboard"], ["Where should we spend the budget?", "gap: planner"], ["Will online sales grow next year?", "gap: forecast"],
  ])("says when nothing can help: %s", (q, want) => expect(got(q)).toBe(want));
  it.each(["What is the weather in Paris?", "Who should we hire next?", "When do you open?", "", "???", "the of and", "<img src=x>"])("doesn't pretend to understand: %s", (q) => expect(got(q)).toBe("no match: nothing"));
  it("offers one it can point to, and two that are gaps", () => { expect(TRY.map((q) => reply(q).kind)).toEqual(["look here", "gap", "gap"]); });
});

describe("the menu as data, for an AI", () => {
  const both: Kept[] = [{}, { count: true, coupon: false }, { count: true, coupon: true }, { count: false, coupon: false }];
  it("holds everything on the menu, with its trust, limit and who to ask", () => { for (const k of both) { const things = record(k).menu.flatMap((q) => q.things); expect(things).toHaveLength(arrived(k) ? 7 : 6); for (const t of things) for (const v of [t.name, t.tells_you, t.trust, t.limit, t.ask]) expect(v).not.toBe(""); } });
  it("gives the same coupon answer as the screen, and says when a source disagreed", () => { for (const k of both) { const a = record(k).menu.flatMap((q) => q.things).flatMap((t) => t.answers ?? []); expect(a).toHaveLength(1); expect(a[0]!.answer).toBe(coupon(k).says); expect(a[0]!.disagreement ?? "").toBe(coupon(k).note); } });
  it("lists what it can't answer, until the new file fills the gap", () => { expect(record({}).cannot_answer.map((g) => g.question)).toEqual([TRY[1], TRY[2]]); expect(record({ count: true, coupon: false }).cannot_answer.map((g) => g.question)).toEqual([TRY[1]]); });
  it("says when to use each thing, when to say the doubt and when to stop", () => {
    expect(["report", "survey", "forecast", "planner"].map((id) => useFor(item(id)!).split(/[.,]/)[0])).toEqual(["Use it", "Use it", "Use it", "Stop"]);
    for (const k of both) for (const t of record(k).menu.flatMap((q) => q.things)) expect(t.what_to_do, t.name).toMatch(/^High/.test(t.trust) ? /^Use it\. Say where it stops\.$/ : /^None/.test(t.trust) ? /^Stop\./ : /might be wrong and who to ask/);
    expect(useFor(coupon({ count: true, coupon: true }).item)).toContain("might be wrong");
  });
  it("sends every question it can't answer to somebody", () => { for (const k of both) for (const g of record(k).cannot_answer) expect(g.ask).toMatch(/^The .+ lead$/); expect(RULES[0]).toContain("who to ask"); });
  it("says it's made up, and reads back as data", () => { expect(JSON.parse(asText({}))).toEqual(record({})); expect(record({}).about).toContain("Made up"); });
});

describe("the new file", () => {
  const all: Kept[] = [true, false].flatMap((count) => [true, false].map((c) => ({ count, coupon: c })));
  it("puts nothing on the menu until both are decided, or when the count is left out", () => { for (const k of [{}, { count: true }, { coupon: true }, { count: false, coupon: false }, { count: false, coupon: true }]) expect(arrived(k)).toBeUndefined(); });
  it("changes no reply until both are decided, or when nothing in it was believed", () => { for (const k of [{}, { count: true }, { coupon: true }, { count: false, coupon: false }]) for (const q of [...TRY, "Why are sales up?"]) expect(reply(q, k)).toEqual(reply(q)); });
  it("fills the gap only when the count is kept", () => { for (const k of all) expect(got(GAP_QUESTION, k), JSON.stringify(k)).toBe(k.count ? "look here: online" : "gap: report"); expect(reply(GAP_QUESTION, { count: true, coupon: false }).headline).toBe("We had 1,240 online orders last week."); });
  it("disagrees with the menu in words the menu uses, and shows what's behind both before the choice", () => { const f = FACTS[1]!; expect(f.against).toBe(ANSWERED); expect(f.against).toContain("Randomly picked stores"); expect(f.behind).toContain("flat the week it ran"); });
  it("says which source won, and why, whichever was believed", () => {
    for (const k of all) {
      const c = coupon(k), r = reply("Did the coupon bring in sales?", k);
      expect([r.headline, r.detail, r.item]).toEqual([c.says, c.note, c.item]);
      if (k.coupon) { expect(c.says).toMatch(/^No\./); expect(c.item.trust).toMatch(/^Not much/); expect(c.note).toContain("A fair test said yes."); expect(c.source.line).toBe(FACTS[1]!.line); }
      else { expect(c.says).toBe(ANSWERED); expect(c.item.trust).toMatch(/^High/); expect(c.note).toContain("you kept the test"); }
    }
    expect(coupon({ count: true })).toMatchObject({ says: ANSWERED, note: "", swapped: false });
  });
  it("doesn't claim there is a test on the menu once it has been replaced", () => { expect(reply(TRY[1], { count: true, coupon: true }).detail).toBe("There's no test on the menu."); expect(reply(TRY[1], { count: true, coupon: false }).detail).toContain("The only test"); });
  it("leaves the TV ad untested whatever is decided", () => { for (const k of all) expect(got(TRY[1], k)).toBe("gap: test"); });
  it("shows what's behind each line before the choice, and says made up beside it", () => { expect(FACTS.map((f) => f.sound)).toEqual([true, false]); for (const f of FACTS) expect(f.behind).toMatch(/\.$/); });
  it("survives a trip through the address, and ignores a damaged one", () => { for (const k of [{}, { count: true }, { coupon: false }, ...all]) expect(fromAddress(toAddress(k))).toEqual(k); for (const bad of ["", "y", "yyy", "xx", "--"]) expect(decided(fromAddress(bad))).toBe(false); });
});
