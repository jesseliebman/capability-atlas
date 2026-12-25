# Decisions

Each records the choice, what was rejected, and the cost.

**ADR-001: A guided workflow, not a wiki.** Rejected: free-form pages. The point is that publishing is gated by checks and review. Cost: less flexible than a wiki.

**ADR-002: Rule-based readiness checks, no AI.** Rejected: an LLM quality grader. Rules are explainable, deterministic and testable, and every failure says how to fix it. Cost: cannot judge meaning (a page can pass and still be vague).

**ADR-003: Failures block, warnings advise.** Missing owner, contact, steps or summary length block submission. Missing "not for", unexplained acronyms and stale dates warn. Rejected: blocking on everything, which trains people to ignore the checks.

**ADR-004: Simulated roles, one decision function.** Rejected: real sign-in (out of scope, and a credential-handling risk for a public demo). `can()` returns an allowed flag and a plain-language reason that the UI shows. Cost: roles prove the logic, not security.

**ADR-005: No persistence.** Rejected: localStorage. A public demo that keeps visitors' text has privacy and failure modes with no benefit here. Cost: reload resets; this is stated in the footer.

**ADR-006: Drafts are the only editable state.** Withdrawing or rejecting returns to draft; published pages can only be deprecated. This makes "approval invalidated by change" true by construction rather than by a check.

**ADR-007: Fixed reference date and simulated clock.** Rejected: real time. Staleness and audit times must be reproducible in tests and screenshots. Cost: the demo's "today" is 2026-12-01 and is labeled.

**ADR-008: Facet counts equal the result you would get.** Counts are computed with every other filter and the search applied, leaving out the facet itself. A test checks every option against a real query. Rejected: static totals, which mislead.

**ADR-009: Widgets are pure functions with a spec.** Inputs, validation and an explanation live with the logic, so the UI is generic and the rules are testable at their boundaries.

**ADR-011: End-to-end tests drive the installed Chrome against the production build.** Rejected: downloading Playwright's bundled browsers (a large download for no benefit, since Chrome is on developers' machines and GitHub's runners), and testing the dev server (the deployed artifact is what visitors get). axe runs in the real browser with colour contrast enabled, which jsdom cannot do. Cost: Chrome only; Firefox and Safari are untested.

**ADR-010: Hash routing, vanilla DOM.** Rejected: a framework. The app is small, a static host needs no rewrite rules, and no runtime dependencies keep the supply-chain surface at zero.

**ADR-012: The experience prototype is a separate build.** Rejected: a second page inside the live build, which would publish it on the next merge. `npm run build` never includes it. Cost: a second config. See [PROTOTYPE_EXPERIENCE.md](PROTOTYPE_EXPERIENCE.md).

**ADR-013: The new design is the front page, and the first version stays.** Replaces ADR-012's "not in the live build". One build makes both: the new design at `/`, the first version unchanged at `/first-version/`, with old `#/` links sent on to it. Rejected: deleting the first version, which holds the whole draft, check, approve and publish workflow, and a second repository. The build checks which app is at the front and fails if it's wrong. Cost: two fictional companies, two apps to keep working, and the folder is still called `prototypes`.

**ADR-014: The question box answers only what a line covers.** Replaces scoring by shared words, which always found a nearest line and so gave confident quotes about something else. Each line now lists what a question must have and may have (`prototypes/experience/wording.ts`). One idea left over means no answer. Rejected: a score with a higher threshold, which still lets a near miss through, and a model, which could write a sentence nobody said. Cost: the wording is kept by hand, and an unusual question can miss an answer that is on file. So a miss says "I couldn't find that." Only a gap somebody checked, listed in `GAPS`, says "Nobody wrote that down." ADR-016 adds what a miss shows.

**ADR-015: What you picked is in the address.** `#answer/test` and `#ask/test` survive a reload and can be copied. Rejected: storage, which this app doesn't use. A typed question is not put in the address. Addresses that start with `#/` still belong to the first version.

**ADR-016: A miss shows the closest lines, and never as an answer.** When nothing answers a question, a word search (`closest.ts`) shows up to three source lines headed "These may not answer it." It runs only after the strict rules in ADR-014 have found nothing, and its result can't become an answer: `answer` stays null in the record. A line that was replaced is shown with the one that replaced it. Rejected: raising the score needed until off-topic questions show nothing, because the scores overlap and it would hide lines that help. Rejected: tagging each line by hand, which a document added later wouldn't have. Cost: some questions get lines that don't help, counted in [VERIFICATION.md](VERIFICATION.md).

**ADR-017: One reply, made once.** `reply.ts` makes one of five replies (answered, sources disagree, known gap, closest lines, no match), and the page, the spoken message and the record are all built from it. Rejected: each working out its own wording, which let the spoken message leave out a disagreement the page showed. Cost: the record has two more fields, `reply` and `says`.


**ADR-018: New knowledge is a copy with approved facts added, never an edit.** `authoring.ts` takes the published knowledge and the approved facts and builds a new `Knowledge` for the question box to read. With nothing approved it hands back the published one itself, so a waiting or rejected fact has no way in, and undo is only building it again. Only the lines behind an approved fact can be found, not the rest of its document. An approval is named as the reason an answer changed when taking just that one away changes the reply. Rejected: changing the published lists in place, which would make undo and "nothing changed" hard to prove. Rejected: carrying the decisions into the rest of the app, where the document counts, gaps and saved files would all have to follow them. Cost: what is approved counts on those five screens only, and the page says so.

**ADR-019: A softened word is pointed out after approval, not blocked.** The line says "usually" and the fact says "always". A rule can see that the word is gone, but not whether it matters, so it advises (as in ADR-002 and ADR-003). A fact with no line behind it is different: that is blocked in the rule, not only on the button. Editing and approving is one press, because the reviewer who changes the words is the one who stands behind them. Cost: a wrong fact can be approved, and the page then answers with it, beside its line.

**ADR-020: The answer is in sight, the evidence is one press away.** People said there was too much text to follow. Quotes and the slider now start folded, one proposed fact is open at a time, the team's rows show one sentence until opened, the conflict screen shows only the words that differ, the before-and-after names the approval without repeating its line, and the record shows where each fact stands with the steps folded under it. Limits, what's missing and "not extracted by AI" on the facts screen stay in sight. A browser test caps the words on each screen. Rejected: removing the quotes or caveats, which are the point of the app. Cost: a visitor who never presses + doesn't see a quote on the answer screen.

**ADR-021: The front page is a team becoming visible, and the question-and-answer app moves to `second-version/`.** Replaces ADR-013's front page. The author couldn't connect the mattress story to anything they had lived, so they couldn't judge it. The new one follows what they did: a page of links, a disagreement, a clear page, a menu. Rejected: deleting the second version, which holds the question box and the new-document path, and is tested. Rejected: using the real disagreement or real page counts, which belong to an employer. Cost: three apps and three made-up companies in one build. Old addresses are sent on to the version that owned them.

**ADR-022: A wrong choice is carried forward, not blocked.** Publishing the wrong line lets you go on, and the page and the menu both show what it costs until it's fixed. Rejected: refusing the wrong answer, which turns a judgment into a quiz. Cost: somebody can finish with a page that is still wrong, and the last screen says so.

**ADR-023: No invented company on the front page.** Replaces the ferry company in ADR-021. The author found it as confusing as the mattresses: a visitor had to learn a business before the point could land. The example is now a weekly sales report on a team's Confluence page, which any office has, and every screen says in one line what the author really did. The links to the earlier versions are gone from the last screen, where they read as leftovers. Both versions are still served. Rejected: showing the real pages, counts or disagreements, which belong to an employer. Cost: the example is plainer, and the real rebuild can only be described.

**ADR-024: The front page is organised around the reader's question, not around one mistake.** Replaces the example in ADR-023, and ADR-022 for the front page. The author shared a page from the real rebuild, and it showed the demo had missed the main idea: take everything a team knows, and arrange it by what people come to ask. So a visitor now hunts for one answer in a pile, sorts the pile by question, sees how ready each thing is and how far to trust it, and then finds the same answer in one press. Rejected: keeping the disagreement, which was one step of the work and not the point of it. Rejected: using anything from the real page. Only its shape is borrowed; every file, question, status name and answer here is made up. Cost: the demo no longer shows the wrong answer being published.
