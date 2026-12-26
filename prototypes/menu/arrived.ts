import type { Item } from "./content";

/**
 * A new file arrives. It says two things, and only one has something behind it. The visitor decides on both.
 * No page code in here. The file and everything in it are made up, like the rest.
 */
export type FactId = "count" | "cause";
export type Kept = Partial<Record<FactId, boolean>>;
export const FILE = { name: "export (1).csv", from: "The online lead", date: "April 2, 2026" } as const;
/** `line` is what the file says. `sound` is whether anything backs it. The other two are what the visitor is told after deciding, never before. */
export interface Fact { id: FactId; line: string; behind: string; sound: boolean; kept: string; left: string }
export const FACTS: Fact[] = [
  { id: "count", line: "We had 1,240 online orders last week.", behind: "It's a count of every order.", sound: true, kept: "Good call.", left: "That leaves the gap open." },
  { id: "cause", line: "The new homepage is why sales are up.", behind: "Nobody tested it.", sound: false, kept: "Now the menu says it anyway.", left: "Good call." },
];
export const fact = (id: FactId) => FACTS.find((f) => f.id === id)!;
export const decided = (k: Kept) => FACTS.every((f) => k[f.id] !== undefined);

/** What goes on the menu. Nothing until both are decided, and nothing if both were left out. An unbacked line lowers the trust of the whole thing. */
export function arrived(k: Kept): Item | undefined {
  if (!decided(k) || (!k.count && !k.cause)) return undefined;
  return {
    id: "online", file: FILE.name, inside: "", name: "Online sales", question: "working", status: "In use",
    tells: [k.count && fact("count").line, k.cause && fact("cause").line].filter(Boolean).join(" "),
    trust: !k.cause ? "High. It's a count of every order." : k.count ? "Some. The orders are counted, but nobody tested the homepage." : "None yet. Nobody tested the homepage.",
    limit: k.cause ? "It can't show that the homepage did it." : "It can't tell you why.", who: FILE.from,
  };
}

/** The decisions as two letters for the address: y, n, or - for not yet. Anything else reads as nothing decided. */
export const toAddress = (k: Kept) => (FACTS.some((f) => k[f.id] !== undefined) ? FACTS.map((f) => (k[f.id] === undefined ? "-" : k[f.id] ? "y" : "n")).join("") : "");
export const fromAddress = (t: string): Kept => (/^[yn-]{2}$/.test(t) ? Object.fromEntries(FACTS.flatMap((f, i) => (t[i] === "-" ? [] : [[f.id, t[i] === "y"]]))) : {});
