import type { Asked } from "./questions";

/** Held back. Written with the others, but not run until the matching was finished. */
export const HELD_BACK: Asked[] = [
  { q: "Did the comparison chart help?", want: ["A1"] },
  { q: "What's the smallest number of clicks you'd test with?", want: ["C04"] },
  { q: "Is it OK to end a test early if it looks good?", want: ["C05"] },
  { q: "Why are there two different numbers for the pillow guide?", want: ["A4"] },
  { q: "How quickly can you tell me which number is right?", want: ["C20"] },
  { q: "What do you need from me before a test?", want: ["C03"] },
  { q: "How many mattresses came back?", want: ["A2"] },
  { q: "How long do stores give people to change their minds?", want: [] },
  { q: "If a store cuts its payout halfway through, is the test ruined?", want: [] },
  { q: "How expensive is a page rebuild?", want: [] },
  { q: "Whose number wins if the owners can't agree?", want: [] },
  { q: "How long did it take people to buy after they clicked?", want: [] },
  { q: "Which readers clicked the most?", want: [] },
  { q: "How many people work on the testing team?", want: [] },
];
