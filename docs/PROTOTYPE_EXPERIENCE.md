# Experience prototype

**Status: a design prototype for review. It is not the live app and is not deployed.** The live build (`npm run build`) does not include it.

## Run it

```bash
npm ci
npm run prototype
```

Then open the address it prints. `npm run e2e:prototype` runs its browser tests.

## The question it answers

*What would Capability Atlas look like if the page did the explaining, rather than the admin tool behind it?*

- **Who is asking:** a program lead at Kettleworth, a fictional chain of fitness clubs, about to spend money.
- **What they are deciding:** whether to involve the measurement team, and for what.
- **What is missing:** the answer exists, but in an exit interview, a chat thread, a ticket export and an outdated deck.
- **What the page makes possible:** choosing a question, seeing what the team can say, how long it takes, and when not to call.

## What it demonstrates

| Asked for | Where to look |
|---|---|
| Knowledge accumulation and synthesis | "None of this was written for you": choose a sentence and its source documents light up. One conflict between an old slide and a newer interview is settled in view. |
| Capability storytelling | The four running lanes: each is a question in the asker's words, not a service name. |
| Executive navigation | Four questions, one answer, three facts. Nothing else opens until asked. |
| Interactive widgets | The holdout walkthrough and the "Can you test it?" planner. |
| Visual branding | A running track, drawn in SVG. It is the menu and also the picture for "same start line, one difference". |
| Progressive disclosure | Short / Full detail, and Show sources. |
| Searchable transcript | Search the walkthrough's text; the picture moves to the matching step. |
| Structured content beside the visuals | The same record as a page, a table, and JSON. |
| Source-backed retrieval | The question box quotes a stored sentence with its source, or says nobody wrote it down. |

## What is real and what is not

- Everything about Kettleworth is invented: people, documents, quotes, numbers.
- The synthesis was done by hand. The prototype shows the result of extraction; it does not extract.
- Retrieval matches words and quotes stored sentences. No AI model is called. Unusual wording can miss an answer that exists, or land on the nearest capability.
- The test arithmetic is real: a 95% range for the difference between two proportions, and the standard sample size formula (80% power, 5% two-sided). It assumes people are randomised one by one, not club by club.
- Nothing is saved or sent.

## Choices and their cost

- **A second app beside the first, sharing only the DOM helper.** Rejected: restyling the live app. The live workflow, checks and tests are untouched. Cost: two designs exist until one is chosen.
- **A different fictional organization from the live demo's.** A measurement team gives a business question worth asking. Cost: adopting it means moving the live demo off Tidewater Co-op, or keeping both.
- **Two typefaces added as development dependencies** (Barlow, open licence), bundled only into the prototype. The live app still has no runtime dependencies.
- **Prototype browser tests are not in CI.** Its unit tests are, because they run with the rest. Changing the workflow is left for whoever adopts the design.

## Decisions needed before any of this goes live

1. Does this direction replace the live homepage, sit in front of the existing workflow, or stay a prototype?
2. Which fictional organization should Atlas use?
3. Should contributors reach the existing draft, check and approve workflow from this page?
