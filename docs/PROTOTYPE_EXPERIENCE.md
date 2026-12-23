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

## How somebody gets through it without help

It opens on the first question, not on a tour. A short tour is there for anybody who wants it: three stops on the real controls, with Back, Next and Skip, and it puts you back exactly where you were. Nothing in the app depends on it, and the browser tests run without it.

An earlier version opened with a card and a longer walkthrough. The first reviewer still couldn't tell what to press after closing it, so the help moved into the screens: each one says why it matters, and each button is named for what it leads to.

One screen at a time, with one thing to do on it. The button that moves you on is yellow and always in the same corner. When there is something to do first, that spot says what it is. Going back is one button, and the browser's own Back works too.

The first version was one long page with controls at the top. Its buttons worked, but what they changed was further down, so pressing them looked like nothing happened. Two rules came out of that, and browser tests hold both at phone and laptop size:

1. Whatever a press changes is on the screen when you press it.
2. Every screen shows what to do next without scrolling.

## From scattered to searchable

1. **Scattered.** The first screen shows the seven documents the answers are buried in.
2. **Connected.** The answer names the documents it was put together from.
3. **Clear.** Each sentence opens to show who said it, and which source won when two disagreed.
4. **Searchable.** Ask a question and the same fact shows up twice: as a person reads it, and as the record a search engine or an AI would get. When nobody wrote the answer down, both say so.

All four read one file, `prototypes/experience/corpus.ts`. A browser test checks that the documents named on the answer are exactly the ones quoted on the next screen, and that the record matches the words on the page.

## How it ends

The last screen's main button is "Read how I built this", which opens the case study. "Try another scenario" sits beside it and goes back to the first real choice without clearing anything. It used to be one yellow "Start over", which wiped the work and led nowhere.

## Taken out because it got in the way

"Read the coin-flip story as text", which had its own search box. It put two search boxes on one screen, and the story's words are already on every step of it.

## What it demonstrates

| Asked for | Where to look |
|---|---|
| Fragmented sources | The first screen, and "Who says so": seven documents, none written for this purpose |
| Reconciling conflicting or incomplete knowledge | A 2024 slide says 200 clicks, a newer interview says 500. Ask "Did the new page work?" and open "When not to call us" to see who won. "Still missing" names one gap per topic |
| A structured foundation | The same facts as sentences with sources, and as the record under each answer on the last step |
| A polished experience made from it | The questions, the answers and the question box all read the same facts |
| Machine-readable content | The record under each answer, and "Everything on file about this" below it |
| Source-backed answers | The question box quotes a stored sentence and its source, or says nobody wrote it down |

## Functional and simulated

| Works | Simulated |
|---|---|
| The question box: matches words, quotes stored sentences | No AI model is called. Unusual wording can miss an answer that exists |
| "Could your own page be tested?": the standard sample size formula (80% power, 5% two-sided) | The traffic and click figures you start with |
| The gap and its likely range: a 95% range for the difference between two shares | The 600 and 500 in the example |
| Links from every sentence to its source | The documents, people and quotes. The gathering and settling were done by hand; the prototype shows the result |

Nothing is saved or sent.

## Choices and their cost

- **A second app beside the first, sharing only the DOM helper.** The live workflow, checks and tests are untouched. Cost: two designs exist until one is chosen.
- **A mattress review site instead of the live demo's Tidewater Co-op.** The lane is one the author has worked in. Every name, number and document is invented. Cost: adopting it means moving the live demo, or keeping two companies.
- **One family look.** Archivo, ink, off-white and yellow are shared with the portfolio and the other apps. Red is Atlas's own.
- **The prototype's browser tests run in CI**, after the live app's.

## Decisions needed before any of this goes live

1. Does this replace the live homepage, sit in front of the existing workflow, or stay a prototype?
2. Does the live demo move to Pillow Fort?
3. Should contributors reach the existing draft, check and approve workflow from this page?
