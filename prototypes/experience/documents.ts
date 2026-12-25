import { CLAIMS, type Source } from "./corpus";
import type { Rule } from "./logic";

/**
 * The two documents that arrive, and the facts proposed from them. All of it was written by hand for this demo, and all of it is invented.
 * Nothing here is part of the published answers. authoring.ts decides what gets in, and only once it is approved.
 */
export interface Proposal {
  id: string;
  doc: string;
  cap: string;
  text: string;
  /** The lines it came from. Empty means nobody can point to one, so it can't be approved. */
  cites: string[];
  /** The published gap this fills. */
  closes?: string;
  /** The published fact it disagrees with. */
  against?: string;
  /** Where the two differ, in a few words each, so nobody has to compare two long sentences. */
  differs?: { on: string; old: string; new: string };
  /** What it is an answer to, by the same rules as every other line. One that disagrees with a fact answers what that fact answers. */
  rules: Omit<Rule, "id">[];
}

export const EMAIL: Source = { id: "K8", title: "Email from the partnerships lead", kind: "Email", date: "2026-11-30", lines: [
  { id: "K8.1", text: "Every store we send readers to now gives people 100 nights to return a mattress, counted from delivery." },
  { id: "K8.2", text: "The refund usually arrives within ten days." },
  { id: "K8.3", text: "I still have no rule for what we do when a store changes its payout." },
] };
export const NOTES: Source = { id: "K9", title: "Notes from the numbers meeting", kind: "Meeting notes", date: "2026-11-24", lines: [
  { id: "K9.1", text: "Each number still has one owner. Changes are now reviewed every Friday." },
] };
export const DOCUMENTS = [EMAIL, NOTES];

const WINDOW = { close: "CLOSE", closes: "CLOSE", night: "NIGHT", nights: "NIGHT" };
const REFUND = { refund: "REFUND", refunds: "REFUND", quick: "FAST", quickly: "FAST", fast: "FAST", slow: "FAST", arrive: "FAST", arrives: "FAST" };
export const PROPOSALS: Proposal[] = [
  { id: "P1", doc: "K8", cap: "kept", text: "People have 100 nights to return a mattress, at every store. The count starts at delivery.", cites: ["K8.1"], closes: "kept", rules: [
    { needs: "HOWLONG|WHEN RETURN WINDOW", allows: "STORE CLOSE PEOPLE MATTRESS", words: WINDOW },
    { needs: "HOWLONG RETURN PEOPLE|MATTRESS", allows: "STORE PEOPLE MATTRESS", words: WINDOW },
    { needs: "HOWMANY NIGHT RETURN", allows: "STORE PEOPLE MATTRESS WINDOW", words: WINDOW },
  ] },
  // Wrong on purpose: the line says "usually".
  { id: "P2", doc: "K8", cap: "kept", text: "The refund always arrives within ten days.", cites: ["K8.2"], rules: [
    { needs: "REFUND FAST", allows: "HOWLONG WHEN PEOPLE", words: REFUND },
    { needs: "REFUND HOWLONG", allows: "TAKE FAST PEOPLE", words: REFUND },
  ] },
  // Nothing in the email says this.
  { id: "P3", doc: "K8", cap: "kept", text: "Most people decide in the first month.", cites: [], rules: [] },
  { id: "P4", doc: "K9", cap: "number", text: "Each number has one owner. Changes are reviewed every Friday.", cites: ["K9.1"], against: "C24", differs: { on: "How often are changes reviewed?", old: "Once a month", new: "Every Friday" }, rules: [] },
];
export const claimAgainst = (p: Proposal) => CLAIMS.find((c) => c.id === p.against)!;

/** Asked before and after. Whatever is decided, the last one stays open: nobody has written that rule. */
export const SAME_QUESTIONS = ["When does the return window close?", "Are refunds quick?", "How often are changes to a number reviewed?", "What happens if the payout changes during a test?"];
