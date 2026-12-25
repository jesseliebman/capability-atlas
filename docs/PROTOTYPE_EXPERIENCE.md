# The second version

**Status: kept whole at `second-version/`.** The front page is now the menu, described in [MENU.md](MENU.md). Where this page says "the new design", it means this version.

## Run it

```bash
npm ci
npm run dev:second-version
```

Then open the address it prints. `npm run e2e` runs the browser tests for every version against the production build.

## The question it answers

*The answer already exists. It's in a goodbye interview, a chat thread, old tickets and a slide that was wrong. How does somebody get it in ten seconds and trust it?*

Pillow Fort is a fictional site that reviews mattresses. When a reader buys one, the store pays Pillow Fort. Somebody wants to rebuild a page, and the page-testing team can tell them whether it will really help.

## The most important product decision

**Every sentence keeps its source, and what nobody knows is shown as missing.** A polished page with no sources is a rumor in a nice font. So when two sources disagree the page says which one won and why, and when nobody wrote something down it says "Still missing" instead of filling the gap.

## How somebody gets through it without help

Three screens: pick a question, read the answer and who said it, ask your own. The button that moves you on is solid red and always in the same corner. Going back is one button, the browser's own Back works too, and a reload comes back to the same question. There is no tour: three screens don't need one.

Browser tests hold three rules:

1. Whatever a press changes is on the screen when you press it.
2. Every screen shows what to do next without scrolling.
3. Every screen has a limit on the words you can see before you open anything. Quotes, the full record and what's made up are one press away.

## From scattered to searchable

1. **Scattered.** The first screen says how many documents the answer is spread over.
2. **Connected and clear.** The first line answers the question, or says no result is on file. Then come its limits and what's missing. How to work with the team is folded away. The page says how many it was put together from. Each sentence opens to show who said it, and which source won when two disagreed.
3. **Reusable.** "See what an AI would be given" opens the answer and everything on file about that question: facts, sources, what the words mean, caveats, what's missing, and what the slider shows, in words. It saves as JSON or Markdown.
4. **Searchable.** Ask a question and the same fact is there twice: as a person reads it, and, folded away, as data an AI could read. No AI or search engine is connected. When a known gap is asked about, both say nobody wrote it down. When the box just can't find an answer, it says that instead, and shows up to three lines that may not answer it.

All of it reads one file, `prototypes/experience/corpus.ts`. A browser test checks that the number of documents named is exactly the number quoted.

## The one slider

It's on "Did the new page work?", beside the answer. The two counts are in sight, and pressing "Would that answer hold up?" opens the slider. **It teaches one thing: a result is only as strong as the unfairness it can survive.**

The new page sent 600 readers to a store and the old one sent 500. Those counts never move. The slider asks what if the new page got more of the readers who were going to a store anyway, and takes that many off the gap.

**Why it tips between 30 and 40.** Luck alone could explain a gap of about 61 store visits. Take away 30 and 70 are left, which is more than 61. Take away 40 and 60 are left, which isn't. The exact point is 38.7. It is worked out from the counts, not picked: 1.96 standard errors for the difference between two shares. A second standard sum gives the same answer, and in 2 million simulated tests of two equal pages, luck beat 61.3 in 4.9% of them. The 1-in-20 cutoff is a convention. A stricter one tips at about 19 and a looser one at about 49.

**It is a sensitivity check, not a recomputed test.** The 61.3 is worked out once from the counts and held fixed at every stop. The slider shows how sturdy the finding is, and does not estimate or correct for a real difference between the groups.

**What it doesn't say.** Store visits aren't sales. The text says whether the gap is bigger than luck, not that the page caused it.

- The counts and the slider's result are drawn apart, and a browser test checks that the counts and bars stay the same at every stop.
- The sum is in the knowledge view and the saved files, not on the main page.
- The other three questions have no slider, and one line that points here. They have no counts to reason about, and a slider there would only be decoration.

## How it ends

The last screen's main button is "How I built this", which opens the case study. "Try another" sits beside it and goes back to the first choice without clearing anything. One quiet link opens the first version's write, check, approve and publish workflow in a new tab. Under the answer are the other two apps, by the question each one answers, and the way back to the site.

## A new document arrives

The first three screens show finished knowledge. A second path, five screens long, shows how it gets that way. One link leads to it from the last step, under the reply, and `#new-document` opens it directly. Nobody who skips it sees anything else that's different.

1. **Email.** A made-up email says something nobody had written down.
2. **Facts.** Three proposed facts, one open at a time, each beside its line. One is right. One says "always" where the line says "usually". One has no line, so it can't be approved.
3. **Conflict.** Meeting notes disagree with the wiki. The screen shows only where they differ, "Once a month" or "Every Friday", and both lines open under it. Replace the old fact, keep it, or keep both.
4. **Answers.** The same four questions, before and after, with the approval that made the difference. One gap closes and one stays open.
5. **Record.** Where each fact stands. Every step, who took it and why opens under it. It saves as JSON.

The facts were written by hand for this demo. No AI extracted them, and the page says so. The two people, the clock and the ten-letter reason come from the first version's rules.

## Taken out because it got in the way

It took nine presses to reach the end. Five of them walked through how a fair test works, one coin flip at a time. That is a good lesson about testing pages, and this app is about finding answers. The "could your own page be tested?" calculator went with it. Both are in the history. The slider in that walkthrough changed the old page's count, so it was replaced with the one above instead of brought back.

## What it demonstrates

| Asked for | Where to look |
|---|---|
| Fragmented sources | Seven documents, none written for this purpose |
| Reconciling conflicting or incomplete knowledge | A 2024 slide says 200 clicks, a newer interview says 500. Ask "Did the new page work?" and open "Working with this team" to see who won. "Still missing" names one gap per topic |
| A structured foundation | The same facts as sentences with sources, and as the record under each answer on the last step |
| A polished experience made from it | The questions, the answers and the question box all read the same facts |
| Machine-readable content | "See what an AI would be given", on the answer and under each reply on the last step |
| Interaction that teaches something | The slider on "Did the new page work?" |
| Source-backed answers | The question box quotes a stored sentence and its source, says nobody wrote it down for a known gap, or says it couldn't find an answer and shows the closest lines as unsure |

## Functional and simulated

| Works | Simulated |
|---|---|
| The question box: quotes a stored sentence only when it covers everything the question asks | No AI model is called. Unusual wording can miss an answer that exists. The misses are counted in [VERIFICATION.md](VERIFICATION.md) |
| Links from every sentence to its source | The documents, people and quotes. The gathering and settling were done by hand; the prototype shows the result |

Nothing is saved or sent.

## Choices and their cost

- **A second app beside the first, sharing only the DOM helper.** The first version's workflow, checks and tests are untouched. Cost: two designs to keep working.
- **A mattress review site instead of the first version's Tidewater Co-op.** The lane is one the author has worked in. Every name, number and document is invented. Cost: two fictional companies.
- **One family look.** Overpass, Source Serif italic for quiet lines, ink, off-white and yellow are shared with the portfolio and the other apps. Red is Atlas's own.
- **Browser tests for both apps run in CI**, on the build that gets deployed.

## Still open

1. The first version keeps its own company, Tidewater Co-op.
