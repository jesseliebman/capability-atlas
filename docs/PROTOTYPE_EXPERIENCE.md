# Experience prototype

**Status: a design prototype for review. It is not the live app and is not deployed.** The live build (`npm run build`) does not include it.

## Run it

```bash
npm ci
npm run prototype
```

Then open the address it prints. `npm run e2e:prototype` runs its browser tests.

## The question it answers

*The answer already exists. It's in a goodbye interview, a chat thread, old tickets and a slide that was wrong. How does somebody get it in ten seconds and trust it?*

Pillow Fort is a fictional site that reviews mattresses. When a reader buys one, the store pays Pillow Fort. Somebody wants to rebuild a page, and the page-testing team can tell them whether it will really help.

## The most important product decision

**Every sentence keeps its source, and what nobody knows is shown as missing.** A polished page with no sources is a rumor in a nice font. So when two sources disagree the page says which one won and why, and when nobody wrote something down it says "Still missing" instead of filling the gap.

## What it demonstrates

| Asked for | Where to look |
|---|---|
| Fragmented sources | "Seven scraps, one answer": seven documents, none written for this purpose |
| Reconciling conflicting or incomplete knowledge | A 2024 slide says 200 clicks, a newer interview says 500. The page shows who won. "Still missing" names one gap per topic |
| A structured foundation | The same facts as a page, a record, and what a machine reads |
| A polished experience made from it | The four questions, the walkthrough, the planner and the answer box all read the same facts |
| Searchable text | Search the walkthrough's transcript; the picture moves to the matching step |
| Source-backed answers | The question box quotes a stored sentence and its source, or says nobody wrote it down |

## Functional and simulated

| Works | Simulated |
|---|---|
| The question box: matches words, quotes stored sentences | No AI model is called. Unusual wording can miss an answer that exists |
| "Can you test it?": the standard sample size formula (80% power, 5% two-sided) | The traffic and click figures you start with |
| The gap and its likely range: a 95% range for the difference between two shares | The 600 and 500 in the example |
| Links from every sentence to its source | The documents, people and quotes. The gathering and settling were done by hand; the prototype shows the result |

Nothing is saved or sent.

## Choices and their cost

- **A second app beside the first, sharing only the DOM helper.** The live workflow, checks and tests are untouched. Cost: two designs exist until one is chosen.
- **A mattress review site instead of the live demo's Tidewater Co-op.** The lane is one the author has worked in. Every name, number and document is invented. Cost: adopting it means moving the live demo, or keeping two companies.
- **One family look.** Archivo, ink, off-white and yellow are shared with the portfolio and the other apps. Red is Atlas's own.
- **Prototype browser tests are not in CI.** Its unit tests are.

## Decisions needed before any of this goes live

1. Does this replace the live homepage, sit in front of the existing workflow, or stay a prototype?
2. Does the live demo move to Pillow Fort?
3. Should contributors reach the existing draft, check and approve workflow from this page?
