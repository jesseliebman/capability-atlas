/**
 * A second held-back set, for the closest lines. Written from the documents alone, before the matching code was opened or the search existed,
 * and run once at the end. The same author built the search, so this is a check against tuning, not an outside test.
 * `want` lists the answers that would be right. `lines` lists the source lines a person would want to be shown. Both empty means the documents don't say.
 */
export interface Held { q: string; want: string[]; lines: string[]; kind: "on file" | "not on file" | "off topic" }

export const SECOND_SET: Held[] = [
  { kind: "on file", q: "Were both versions live at the same time?", want: ["C01", "A1"], lines: ["K5.1"] },
  { kind: "on file", q: "How big was the audience for each version?", want: ["A1"], lines: ["K5.4"] },
  { kind: "on file", q: "Was there a sale going on last month?", want: [], lines: ["K1.3"] },
  { kind: "on file", q: "What day do number changes get looked at?", want: ["C24"], lines: ["K4.3"] },
  { kind: "on file", q: "What do people ask your team for most often?", want: [], lines: ["K6.1"] },
  { kind: "on file", q: "How fast do you answer number questions?", want: ["C20"], lines: ["K6.2"] },
  { kind: "on file", q: "When is it safe to celebrate a sale?", want: ["C10"], lines: ["K1.4"] },
  { kind: "on file", q: "Why does Partnerships show less money than the dashboard?", want: ["A4"], lines: ["K2.2", "K2.1"] },
  { kind: "on file", q: "What did the old slides recommend for clicks?", want: ["C04"], lines: ["K3.1"] },
  { kind: "on file", q: "Are visitors from ads the same as visitors from search?", want: ["C09", "C11"], lines: ["K7.1"] },
  { kind: "on file", q: "What should I show next to revenue per visitor?", want: ["C17", "C13"], lines: ["K7.3"] },
  { kind: "on file", q: "What if zero falls inside the range?", want: ["M3"], lines: ["K4.5"] },
  { kind: "on file", q: "How long was the readout?", want: ["C02"], lines: ["K5.2"] },
  { kind: "on file", q: "What slows down a fix-next request?", want: ["C15", "C14"], lines: ["K6.3", "K6.1"] },
  { kind: "on file", q: "Is 25 people enough to say anything?", want: ["C12"], lines: ["K7.2"] },
  { kind: "on file", q: "Can you prove the page did it once everyone has it?", want: ["C03", "C18"], lines: ["K1.1"] },
  { kind: "not on file", q: "What was the holiday sale discount?", want: [], lines: [] },
  { kind: "not on file", q: "Who was the head of page testing?", want: [], lines: [] },
  { kind: "not on file", q: "How many days before a store refuses a returned mattress?", want: [], lines: [] },
  { kind: "not on file", q: "Which ad brought in the most readers?", want: [], lines: [] },
  { kind: "not on file", q: "How much would redoing the pillow guide cost us?", want: [], lines: [] },
  { kind: "not on file", q: "What color was the new chart?", want: [], lines: [] },
  { kind: "off topic", q: "What's the weather tomorrow?", want: [], lines: [] },
  { kind: "off topic", q: "Can I bring my dog to the office?", want: [], lines: [] },
  { kind: "off topic", q: "How do I reset my password?", want: [], lines: [] },
  { kind: "off topic", q: "Who won the game last night?", want: [], lines: [] },
  { kind: "off topic", q: "What time does the cafeteria open?", want: [], lines: [] },
  { kind: "off topic", q: "Is my health insurance changing next year?", want: [], lines: [] },
];
