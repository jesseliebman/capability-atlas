import { describe, expect, it } from "vitest";
import { arrived, decided, FACTS, fromAddress, toAddress, type Kept } from "../prototypes/menu/arrived";
import { GAP_QUESTION, reply, TRY } from "../prototypes/menu/ask";
import { ANSWERED } from "../prototypes/menu/content";

const got = (q: string, k?: Kept) => { const r = reply(q, k); return `${r.kind}: ${r.item?.id ?? "nothing"}`; };

describe("the question box", () => {
  it.each(["Did the coupon bring in sales?", "did the coupon work", "Does a coupon help sell more?", "Did coupons make a difference?"])("answers the leader's question, however it's put: %s", (q) => { expect(got(q)).toBe("answer: test"); expect(reply(q).headline).toBe(ANSWERED); });
  // Sharing words with that question isn't asking it, so these get the file and not the "yes".
  it.each(["Why did the coupon work?", "Did the coupon hurt sales?", "Did the coupon not work?", "How many coupons were used?", "Will the coupon work again next year?", "Did the coupon work online?", "Should we run the coupon again?"])("never says yes to a different question: %s", (q) => expect(got(q)).toBe("look here: test"));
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

describe("the new file", () => {
  const all: Kept[] = [true, false].flatMap((count) => [true, false].map((cause) => ({ count, cause })));
  it("puts nothing on the menu until both are decided, or when both are left out", () => { for (const k of [{}, { count: true }, { cause: true }, { count: false, cause: false }]) expect(arrived(k)).toBeUndefined(); });
  it("changes no reply until something is on the menu", () => { for (const k of [{}, { count: true }, { count: false, cause: false }]) for (const q of [...TRY, "Why are sales up?"]) expect(reply(q, k)).toEqual(reply(q)); });
  it("fills the gap only when the count is kept", () => { for (const k of all) expect(got(GAP_QUESTION, k), JSON.stringify(k)).toBe(k.count ? "look here: online" : "gap: report"); expect(reply(GAP_QUESTION, { count: true, cause: false }).headline).toBe("We had 1,240 online orders last week."); });
  it("only calls trust high when everything kept has something behind it", () => { for (const k of all) { const i = arrived(k); if (i) expect(/^High/.test(i.trust), JSON.stringify(k)).toBe(k.count && !k.cause); } });
  it("repeats an unbacked reason once somebody puts it on the menu, and says nobody tested it", () => { const r = reply("Why are sales up?", { count: true, cause: true }); expect(r.headline).toContain("homepage"); expect(r.item!.trust).toContain("nobody tested"); expect(got("Why are sales up?", { count: true, cause: false })).toBe("gap: dashboard"); });
  it("leaves the TV ad untested whatever is decided", () => { for (const k of all) expect(got(TRY[1], k)).toBe("gap: test"); });
  it("shows what's behind each line before the choice, and says made up beside it", () => { expect(FACTS.map((f) => f.sound)).toEqual([true, false]); for (const f of FACTS) expect(f.behind).toMatch(/\.$/); });
  it("survives a trip through the address, and ignores a damaged one", () => { for (const k of [{}, { count: true }, { cause: false }, ...all]) expect(fromAddress(toAddress(k))).toEqual(k); for (const bad of ["", "y", "yyy", "xx", "--"]) expect(decided(fromAddress(bad))).toBe(false); });
});
