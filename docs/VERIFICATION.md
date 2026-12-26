# Verification Log

Date: 2026-12-21 · Build: v0.1.0

## Automated
| Gate | Result |
|---|---|
| `npm test` | 94 tests passing: 62 core (`tests/core.test.ts`) and 32 UI journey and accessibility (`tests/ui.test.ts`) |
| `npm run typecheck` | clean (`strict`, `noUncheckedIndexedAccess`) |
| `npm run build` | succeeds; about 56.6 kB JS (19.5 kB gzip), 7.1 kB CSS |
| `npm run e2e` | 23 real-browser tests (Playwright driving Chrome against the production build) passing, in CI as well |
| axe-core (WCAG 2.0, 2.1, 2.2 A and AA, plus best practices) in jsdom | 0 violations in 14 audited states. The audit found a real heading-order problem during the build, so it is known to detect issues |

## Acceptance criteria status
| AC | Status | Evidence |
|---|---|---|
| AC-01..03 | Met | seed tests: counts, fields, no real company names, published entries have no failing check, warnings exist |
| AC-04..08 | Met | search, facet-count and visibility tests; UI test of search, filters, empty state |
| AC-09, 10 | Met | UI tests: section order, stale statement in words |
| AC-11, 12 | Met | 8 widget tests at range boundaries; UI test of live update, error text, `aria-invalid` |
| AC-13 | Met | UI test of audit trail order |
| AC-14 | Met | JSON round-trip for all 13 published entries; malformed file reports one reason each; import tested through the UI. E2E: the Markdown and JSON downloads are real browser downloads whose contents are checked, and an exported file imports back as a draft |
| AC-15..19 | Met | 15 checks with boundary tests; UI test that checks update on typing and the preview uses the page renderer |
| AC-20..24 | Met | Workflow tests: guards, reasons, rejection comment length, withdraw, deprecate, no mutation, append-only history |
| AC-25 | Met | gap tests and UI test |
| AC-26 | Met | routing tests, not-found views, skip link. E2E: back and forward through real browser history, deep links, unknown routes |
| AC-27 | Met | `fetch` spy never called through the journey; source scanned for network primitives, `innerHTML` and `localStorage`. E2E: no request leaves the app's own origin, and nothing is stored in localStorage, sessionStorage or cookies |
| AC-28 | Met | labels asserted in a test; README states it |
| AC-29 | Met | probe `<img onerror>` rendered as text, no element, no script run |
| AC-30 | Met for axe, contrast, focus and announcements; real screen reader not tested | See below |
| AC-31 | Met | E2E: no horizontal page scroll at 320 px and 375 px on 7 views. Previously measured by hand |
| AC-32 | See Release | |

## Accessibility pass
| Check | Method | Result |
|---|---|---|
| Automated | axe on every view and key state, including the editor with failing checks, widget with an error, rejected and published states | 0 violations |
| Contrast | Computed ratio for 700 text elements across 8 views in a real browser (by hand), and now automatically: axe with colour contrast enabled runs in Chrome on 9 views plus two states (widget error, empty search). A deliberate mutation (lightening the muted text colour) made the suite fail, so the check is live | Minimum 5.3:1 (disabled buttons, which WCAG exempts); no violations. AA needs 4.5:1 |
| Keyboard | Real keystrokes in a browser: skip link, search typing, filter focus retention, opening a result, widget fields with valid and invalid input, Workbench to New capability to typing the name | Operable; visible 2.4 px focus ring; no traps |
| Keyboard, rest of the journey | E2E: every workflow step (submit, reject, approve, publish) is performed by focusing the button and pressing Enter, with the role switched through the select. The skip link, search typing, Space on a filter, and focus retention are also tested with real key events | Met. Tab order was not asserted stop by stop |
| Focus and announcements | Each view change focuses the heading, sets the title and announces it; role switches are announced | Met |
| Reflow | 320 px viewport, all views | Pass after one fix (below) |
| Non-colour status | Every status and check has a word and an icon as well as colour | Met |

## Bugs found by verification, and fixed
1. **Heading order** (axe): page sections were `h3` under an `h1`. Sections are now `h2` on a page and `h3` inside the editor preview.
2. **Skip link broke routing** (real keyboard): the skip link changed the hash to `#main`, which the router read as an unknown route. It now focuses `main` directly. A test covers it.
3. **Initial load stole focus** (real keyboard): focus went to the heading on first load, skipping the skip link for keyboard users. First load no longer moves focus.
4. **Table overflow at 320 px** (browser measurement): hidden text inside table cells escaped the scroll container and widened the page to 475 px. The container is now a positioning context.
5. **Search missed text in service level and limits** (test): added to the searched body fields.

## Release
| Item | Status |
|---|---|
| CI and Pages deployment | See the repository's Actions tab; recorded in the portfolio case study once live |

## Known gaps
- No testing with a real screen reader (NVDA, JAWS, VoiceOver); announcements are verified as DOM text in status regions only.
- The first version's browser tests run in Chrome only, and at two phone widths rather than on real devices. The front page also runs in Firefox and WebKit (see the last section).
- The readiness checks cannot judge meaning. A page can pass and still be vague.
- The three live widgets are samples with invented rules.
- One scripted scenario and one fictional company.

## The new design as the front page

Run on the release candidate: type check clean; 119 unit tests pass; 55 browser tests pass against the production build (29 of the new design, 23 of the first version and 3 of what the site serves). They cover every step with the tour never opened, the optional tour, keyboard use, the ending and its case study link, reflow at 320 and 375px, and axe. The first version's own code is unchanged.

Checked by hand-run script on the same build, with every page answering at its public address: open the app, finish it with and without the tour, read the case study, open the app again from there, and go back to the portfolio, at 320, 375 and 1280px. Putting the first version at the front on purpose made the build check fail.

Chromium only. Not checked with a screen reader, on a real phone, or with somebody seeing it for the first time.

## Shorter path (2026-12-23)
Type check clean; 128 unit tests pass; 53 browser tests pass against the production build (27 of the new design, 23 of the first version and 3 of what the site serves). The tour and its tests are gone. Not done: a real phone, a real screen reader, Safari itself.

## Answers first (2026-12-24)

Type check clean; 258 unit tests pass; 64 browser tests pass in Chrome against the production build (38 of the new design, 23 of the first version and 3 of what the site serves).

### The question box

The questions in `tests/questions.ts` were written down before the matching was changed. "Right" is the line that answers it, or no answer when nobody wrote one down. An honest miss gives no answer when there was one on file. Wrong is a confident answer to a different question.

| Group | Questions | Before: right, miss, wrong | Now: right, miss, wrong |
|---|---|---|---|
| Different wording | 22 | 11, 5, 6 | 22, 0, 0 |
| Information that is missing | 18 | 8, 0, 10 | 18, 0, 0 |
| Sources that conflict | 12 | 4, 3, 5 | 12, 0, 0 |
| Related but irrelevant | 16 | 1, 0, 15 | 16, 0, 0 |
| **All** | **68** | **24, 8, 36** | **68, 0, 0** |
| Held back, run once at the end | 14 | not run | 12, 2, 0 |

"Before" counts the old service descriptions as right answers to the four starting questions, which flatters it.

The held-back questions were written with the others and by the same author, so they are a check against tuning, not an outside test. The two misses are "How quickly can you tell me which number is right?" and "What do you need from me before a test?" They were left alone. Another 32 trick questions, found while building, are in the tests as well: each must get no answer.

The matching is a hand-kept list. Somebody's own wording will miss more often than these do.

### What a miss says

Every miss used to say "Nobody wrote that down", even for facts on file that the matching didn't reach, such as how many readers each page was shown to. Now only the four known gaps say it. Every other miss says "I couldn't find that." Ten questions with an answer on file, the two misses above among them, are held to that in `tests/question-box.test.ts`. Whether a miss that isn't a known gap is truly missing is still not something the page can tell.

### Other browsers

Run by `cross-browser.yml` on Ubuntu, front page only (41 tests), 2026-12-24.

| Browser | Result |
|---|---|
| Firefox 162.0.1 (Playwright build 1589) | 41 passed |
| WebKit 27.2 (Playwright build 2413) | 41 passed, after one fix. The first run failed one test: reaching the slider by keyboard at 1280px left its result behind the bottom bar. The page now scrolls it into view |

The accessibility checks ran in both, with nothing skipped. This WebKit is the engine Safari is built on, not Safari.

### Contrast that axe couldn't judge

axe returned 33 "incomplete" results over every step, at 345 and 1280px. Each was measured from its computed colors. None is under 4.5:1.

| What | Text on background | Ratio |
|---|---|---|
| Arrows on the four questions | `#141311` on white | 18.57 |
| Bar labels, slider question and amount, sentences, quotes, limits, "Still missing", slider notes, data view label | `#141311` on white | 18.57 |
| Source names under quotes | `#55524a` on white | 7.80 |
| "Your what-if" | `#a82e18` on white | 6.84 |
| The reply as data | white on `#141311` | 18.57 |

axe's best-practice rules, including the one about landmarks, now run on every step with no violations.

### Not done

A real phone, a real screen reader, Safari itself, or anybody seeing it for the first time.

## Closest lines (2026-12-24)

Type check clean; 315 unit tests pass; 82 browser tests pass in Chromium against the production build (59 of the new design and what the site serves, 23 of the first version).

A question nothing answers now gets up to three source lines headed "These may not answer it."

| Questions | Count | Wrong answers | A right line shown |
|---|---|---|---|
| Reported as on file but refused | 7 | 0 | 7 |
| More on file, used while building | 10 | 0 | 10 |
| Second held-back set: on file | 16 | 0 | 13 |
| Second held-back set: not on file | 6 | 0 | none exists. 5 showed lines that don't help, 1 was a known gap |
| Second held-back set: off topic | 6 | 0 | none exists. 2 showed lines that don't help, 4 said nothing was related |

The first two rows were used to build the search, so they say nothing about new questions. The second held-back set (`tests/questions-second-set.ts`) was committed before the search was written and run once, after it was finished. The same author wrote the questions and the search, so it is a check against tuning, not an outside test.

The three on-file questions that showed nothing: "How big was the audience for each version?", "What do people ask your team for most often?" and "Is 25 people enough to say anything?" They were left alone. None of the 16 on-file questions was answered outright.

The older sets still give no wrong answers.

## A new document arrives (2026-12-25)

Type check clean; 361 unit tests pass (46 of them new); 95 browser tests pass in Chromium against the production build (72 of the new design and what the site serves, 23 of the first version). 13 of the browser tests are new: approve all, reject all, keep both, edit, announcements, keyboard, the record, addresses and reload, nothing reaching the rest of the app, and every screen at 320, 345, 390 and 1280px with axe.

Firefox and WebKit, run by `cross-browser.yml` on this branch, front page only: 72 passed in each.

The rules tests ask every question in every test set, before and after. With nothing approved, or everything rejected, all the replies are identical to the published ones. With everything approved, no answer that was already given changes except the one that was replaced.

Found by the new tests and fixed: keeping the old fact was announced as "Rejected", and different closest lines were counted as a changed answer.

Not done: a real phone, a real screen reader, Safari itself, or anybody seeing it for the first time. The three minutes is an estimate, not a measurement.

## Less to read

Words in sight on each screen at 1280px, with everything folded, before and after this change: fixing a page 155 to 72, which number 129 to 72, kept mattress 124 to 60, new page 112 to 76, email 113 to 62, facts 125 to 78, conflict 93 to 45, a changed answer 151 to 84, and the record after three decisions 279 to 66. A browser test caps each screen.

Type check clean; 362 unit tests and 96 browser tests pass in Chrome against the production build. Firefox and WebKit were not run for this change.


## The menu becomes the front page (2026-12-25)

Type check clean; 369 unit tests pass (7 new). 110 browser tests pass in Chrome against the production build: 17 for the front page, 70 for the second version at its new address, 23 for the first version. The front page is checked with axe at 320, 375, 768 and 1280px, and each of its screens is capped at 75 words.

Not done: Firefox and WebKit for the new screens, a real phone, a real screen reader, or anybody seeing it for the first time.

## The ferry company goes (2026-12-25)

The ferry version went live with Firefox and WebKit passing in CI. The front page now uses a weekly sales report on a team's page. Type check clean; 369 unit tests and 111 browser tests pass in Chrome against the production build (18 front page, 70 second version, 23 first version). Firefox and WebKit haven't run on this change yet.

## The front page is sorted by question (2026-12-25)

A pile of files, the question, the page that answers it, the menu. Type check clean; 370 unit tests and 114 browser tests pass in Chrome against the production build (21 front page, 70 second version, 23 first version). The 75-word cap still holds for every screen, and opening something on the last two stays under 95. Firefox and WebKit haven't run on this change yet, and nobody has seen it for the first time.

## Trust labels match their reasons (2026-12-25)

Type check clean; 374 unit tests (4 new) and 119 browser tests pass in Chrome against the production build (26 front page, 70 second version, 23 first version). The front page is checked with axe at 320, 375, 390, 768 and 1280px. The changed screens were looked at in 1280, 390 and 320px windows.

The 75 and 95 word caps are unchanged. The test now also covers the last screen once the answer is found, and the path where the wrong question is picked. The links to the other apps on the last screen are left out of that count.

Not done: a real phone, a real screen reader, or anybody seeing it for the first time. "Under two minutes" hasn't been timed with a person.

## The menu holds the answer (2026-12-25)

Type check clean; 386 unit tests (12 new) and 126 browser tests pass in Chrome against the production build (33 front page, 70 second version, 23 first version). The changed screens were looked at in 345x740 and 1440x900 windows, and both paths into the second version were walked through at both sizes with no console errors.

The first heading at 345px starts 135px down on every screen of both versions. It was 241px on the first screen and 170px on the rest.

Found and fixed: eight questions that share words with a listed gap were told "Nobody wrote that down." They are now tests.

The second version's axe check now measures from the end of each page, as the new-document one already did. With a shorter header, the bar at the bottom covered one control where the page happened to be scrolled.

Not done: Firefox and WebKit, a real phone, a real screen reader, or anybody seeing it for the first time.

## The notes describe a kind of problem (2026-12-25)

Wording only. Type check clean; 386 unit tests and 126 browser tests pass in Chrome against the production build (33 front page, 70 second version, 23 first version). All four front-page screens were looked at in 345x740 and 1440x900 windows. The header still fits one line at 345px, and the 75-word cap is unchanged.

Not done: a real phone, a real screen reader, or anybody seeing it for the first time.

## A shorter last screen (2026-12-26)

Type check clean; 386 unit tests and 127 browser tests pass in Chromium against the production build (34 front page, 70 second version, 23 first version). The front page's screens were looked at in 345x740 and 1440x900 windows.

Three of the second version's tests looked the case study button up by its words. The words now match the first screen's link, so they look it up by its place in the bar.

Not done: Firefox and WebKit, a real phone, a real screen reader, or anybody seeing it for the first time.

## One version (2026-12-26)

Type check clean; 54 unit tests and 48 browser tests pass in Chrome against the production build. The counts are lower because the two older apps and their tests are gone. Every screen of both side paths, and the menu with the new file on it, was looked at in 345x740 and 1440x900 windows. Every old address in the tests opens the right screen.

Not done: Firefox and WebKit on this machine, a real phone, a real screen reader, or anybody seeing it for the first time.

## Two sources that disagree (2026-12-26)

Type check clean; 55 unit tests and 49 browser tests pass in Chrome against the production build. The new file, and the menu after either choice, were looked at in 345x740 and 1440x900 windows. The word limits didn't change: 150 on a side path, 180 on the menu with its answer.

Not done: Firefox and WebKit on this machine, a real phone or a real screen reader.

## The menu as data, and one-line buttons (2026-12-26)

Type check clean; 59 unit tests and 57 browser tests pass in Chrome against the production build. The last screen was looked at, open and closed, in 345x740 and 1440x900 windows.

Not done: Firefox and WebKit on this machine, a real phone or a real screen reader.

## Verification: five sessions' work, brought together (2026-12-26)

- Type check: clean. Unit tests: 59 pass. Browser tests, Chrome: 61 pass.
- Looked at by eye at 345x740 and 1440x900.

**Not checked:** Firefox, Safari, real phones and a screen reader.
