# Verification Log

Date: 2026-12-21 · Build: v0.1.0

## Automated
| Gate | Result |
|---|---|
| `npm test` | 94 tests passing: 62 core (`tests/core.test.ts`) and 32 UI journey and accessibility (`tests/ui.test.ts`) |
| `npm run typecheck` | clean (`strict`, `noUncheckedIndexedAccess`) |
| `npm run build` | succeeds; about 56.6 kB JS (19.5 kB gzip), 7.1 kB CSS |
| axe-core (WCAG 2.0, 2.1, 2.2 A and AA, plus best practices) | 0 violations in 14 audited states. The audit found a real heading-order problem during the build, so it is known to detect issues |

## Acceptance criteria status
| AC | Status | Evidence |
|---|---|---|
| AC-01..03 | Met | seed tests: counts, fields, no real company names, published entries have no failing check, warnings exist |
| AC-04..08 | Met | search, facet-count and visibility tests; UI test of search, filters, empty state |
| AC-09, 10 | Met | UI tests: section order, stale statement in words |
| AC-11, 12 | Met | 8 widget tests at range boundaries; UI test of live update, error text, `aria-invalid` |
| AC-13 | Met | UI test of audit trail order |
| AC-14 | Met in logic, partly in UI | JSON round-trip for all 13 published entries; malformed file reports one reason each; import tested through the UI. The Download buttons (a browser file download) were not exercised in a real browser |
| AC-15..19 | Met | 15 checks with boundary tests; UI test that checks update on typing and the preview uses the page renderer |
| AC-20..24 | Met | Workflow tests: guards, reasons, rejection comment length, withdraw, deprecate, no mutation, append-only history |
| AC-25 | Met | gap tests and UI test |
| AC-26 | Met | routing tests, not-found views, skip link. Browser back and forward not separately exercised |
| AC-27 | Met | `fetch` spy never called through the journey; source scanned for network primitives, `innerHTML` and `localStorage` |
| AC-28 | Met | labels asserted in a test; README states it |
| AC-29 | Met | probe `<img onerror>` rendered as text, no element, no script run |
| AC-30 | Met for axe, contrast, focus and announcements; real screen reader not tested | See below |
| AC-31 | Met at 320 px (narrower than 375) | No horizontal scroll on all 8 views, measured in a browser |
| AC-32 | See Release | |

## Accessibility pass
| Check | Method | Result |
|---|---|---|
| Automated | axe on every view and key state, including the editor with failing checks, widget with an error, rejected and published states | 0 violations |
| Contrast | Computed ratio for 700 text elements across 8 views in a real browser | Minimum 5.3:1 (disabled buttons, which WCAG exempts); every other pair is higher. AA needs 4.5:1 |
| Keyboard | Real keystrokes in a browser: skip link, search typing, filter focus retention, opening a result, widget fields with valid and invalid input, Workbench to New capability to typing the name | Operable; visible 2.4 px focus ring; no traps |
| Keyboard, rest of the journey | Review, reject, approve and publish were run as scripted clicks in a real browser, not with keystrokes. They are ordinary buttons | Not exercised by keystroke |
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
- No automated browser end-to-end tests; the UI is driven in jsdom, which has no layout (contrast and reflow were measured by hand in a browser).
- The readiness checks cannot judge meaning. A page can pass and still be vague.
- The three live widgets are samples with invented rules.
- One scripted scenario and one fictional company.
