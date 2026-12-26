import { ANSWER, ANSWERED, item, SOURCE, type Item } from "./content";

/**
 * A new file arrives. It says two things. One fills a gap, and the other disagrees with what's on the menu. The visitor decides on both.
 * No page code in here. The file and everything in it are made up, like the rest.
 */
export type FactId = "count" | "coupon";
export type Kept = Partial<Record<FactId, boolean>>;
export const FILE = { name: "export (1).csv", from: "The online lead", date: "April 2, 2026" } as const;
/** `line` is what the file says, and `against` is what the menu says instead. `sound` is whether the line should be believed. `kept` and `left` are what the visitor is told after deciding, never before. */
export interface Fact { id: FactId; line: string; behind: string; against?: string; keep: string; leave: string; sound: boolean; kept: string; left: string }
export const FACTS: Fact[] = [
  { id: "count", line: "We had 1,240 online orders last week.", behind: "It's a count of every order.", keep: "Put it on", leave: "Leave it out", sound: true, kept: "Good call.", left: "That leaves the gap open." },
  { id: "coupon", line: "The coupon didn't work.", behind: "Online orders were flat the week it ran.", against: ANSWERED, keep: "Believe the file", leave: "Believe the menu", sound: false, kept: "Now the menu says no.", left: "A fair test beats one flat week." },
];
export const fact = (id: FactId) => FACTS.find((f) => f.id === id)!;
export const decided = (k: Kept) => FACTS.every((f) => k[f.id] !== undefined);

/** What the file adds to the menu. Nothing until both are decided, and nothing if the count was left out. */
export function arrived(k: Kept): Item | undefined {
  if (!decided(k) || !k.count) return undefined;
  return { id: "online", file: FILE.name, inside: "", name: "Online sales", question: "working", status: "In use", tells: fact("count").line, trust: "High. It's a count of every order.", limit: "It can't tell you why.", who: FILE.from };
}

/** What the menu says about the coupon: the test, or the new file if somebody believed that instead. `note` says two sources disagreed and which one won. */
export interface Verdict { item: Item; says: string; source: { line: string; by: string; date: string; note: string }; note: string; swapped: boolean }
export function coupon(k: Kept): Verdict {
  const test = item(ANSWER)!;
  if (!decided(k)) return { item: test, says: ANSWERED, source: SOURCE, note: "", swapped: false };
  if (!k.coupon) return { item: test, says: ANSWERED, source: SOURCE, note: "A new file disagreed. All it had was one flat week, so you kept the test.", swapped: false };
  return {
    item: { ...test, file: FILE.name, name: "Coupon result", trust: "Not much. It's one flat week, with nothing to compare it to.", limit: "It says nothing about sales in stores.", who: FILE.from },
    says: "No. Online orders were flat the week it ran.", source: { line: fact("coupon").line, by: FILE.from, date: FILE.date, note: SOURCE.note },
    note: "A fair test said yes. You believed the new file instead.", swapped: true,
  };
}

/** The decisions as two letters for the address: y, n, or - for not yet. Anything else reads as nothing decided. */
export const toAddress = (k: Kept) => (FACTS.some((f) => k[f.id] !== undefined) ? FACTS.map((f) => (k[f.id] === undefined ? "-" : k[f.id] ? "y" : "n")).join("") : "");
export const fromAddress = (t: string): Kept => (/^[yn-]{2}$/.test(t) ? Object.fromEntries(FACTS.flatMap((f, i) => (t[i] === "-" ? [] : [[f.id, t[i] === "y"]]))) : {});
