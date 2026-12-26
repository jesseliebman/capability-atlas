# Capability Atlas: Acceptance Criteria (v1)

Written before implementation. Each criterion is testable. "Tests" means automated tests named by AC; "Manual" means a recorded browser check in `VERIFICATION.md`.

## Purpose
Teams rarely know what other teams can do for them, how to ask, or what to expect. Capability Atlas shows one answer: **make a capability findable, readable, trustworthy, and safe to publish.** It is not a wiki. The product claim is that a capability page is only published after it passes explicit readiness checks and a recorded review, and that a reader can try a small live sample instead of reading a promise.

## Scenario (fictional)
Tidewater Co-op is an invented regional grocery delivery co-op. Its internal platform teams publish what they offer to the rest of the business. All teams, people, capabilities, numbers and rules are synthetic.

## Primary journey (about 3 minutes)
| Step | Visitor does | Proves |
|---|---|---|
| 1 Discover | Searches "delivery", filters by maturity, opens a capability | Findability, facets, honest status |
| 2 Try | Uses the live sample widget on the page | A capability is shown working, with its rules explained |
| 3 Author | Creates a new capability from the template; sees readiness checks fail; fixes them | Templates and checks make quality visible |
| 4 Review | Submits as Author, switches to Reviewer, rejects with a comment, fixes, resubmits, approves | Roles, guards, recorded rationale |
| 5 Publish | Switches to Admin, publishes; sees it in Discover; reads the audit trail; exports it | Publishing is gated and traceable |
| 6 Find gaps | Opens the Gaps view | The Atlas shows what is missing or stale, not only what exists |

## Exclusions
No accounts or real authentication (roles are a labeled simulation). No backend, database or network calls. No saved drafts across reloads (stated in the UI). No rich text or file upload. No live AI generation; the "plain language" check is a transparent rule set. No analytics. No editing of a published page (only deprecation) in v1.

## Technical approach
Static TypeScript app, Vite, Vitest, no runtime dependencies. A pure, DOM-free core (data, search, readiness checks, workflow state machine, widgets, export) and a thin UI that builds DOM with text nodes only. Hash routing. Fixed reference date (2026-12-01) and a deterministic simulated clock so tests and screenshots are reproducible. Same repo, CI and Pages deployment as QueryForge and ProductFoundry.

## Criteria

### Content and data
- **AC-01** The Atlas ships 15 synthetic entries: 13 published, 1 in review, 1 draft, across 6 domains and all 4 maturity levels. Every entry has every template field.
- **AC-02** Entries are deterministic and contain no employer, real company or real person names.
- **AC-03** Every published seed entry passes all readiness checks without failures. At least one carries a warning, to show warnings do not block.

### Discover
- **AC-04** Search matches every term (AND). Name and alias matches rank above summary matches, which rank above body matches. An empty query lists everything.
- **AC-05** A search with no results says so and suggests clearing filters or lists the closest domains.
- **AC-06** Filters for domain, maturity and audience combine. Counts shown beside each option equal the number of results that option would give, given the other active filters.
- **AC-07** Only published entries appear in Discover. Drafts and in-review entries appear only in the Workbench.
- **AC-08** A deprecated capability is labeled and links to its replacement, and the replacement exists and is published.

### Capability page
- **AC-09** A page renders the template sections in a fixed order: summary, what it does, who it is for, not for, how to engage, service level and limits, owner and contact, last reviewed.
- **AC-10** A stale review (older than 180 days at the reference date) is stated on the page in words, not only by color.
- **AC-11** Three capabilities have a live sample widget. Widgets validate input with specific messages, produce a result, and show how the result was calculated. Each is labeled as a synthetic sample.
- **AC-12** Widget logic is pure and covered at boundary values (limits of each range, invalid values).
- **AC-13** Each page shows its audit trail (who, role, action, time, comment), oldest first.
- **AC-14** A page exports to Markdown and to JSON. JSON import accepts the exported file (round trip) and rejects malformed files with a reason per problem.

### Authoring and readiness checks
- **AC-15** The editor is built from the template. A live preview uses the same rendering code as the published page.
- **AC-16** At least 14 coded readiness checks (AT001...) run on every edit. Each shows pass, warning or fail, with what is wrong and how to fix it.
- **AC-17** Checks cover: name present and unique; summary length; owner and contact; review date valid and not stale; what it does; audience; how to engage (at least 2 steps); not-for present; service level and limits; stable needs a service level; unexplained acronyms; long sentences; placeholder text; deprecation needs a published replacement.
- **AC-18** Failures block submission for review. Warnings do not.
- **AC-19** Acronyms not in the glossary and not expanded inline are listed by name in a warning.

### Publishing workflow
- **AC-20** Status flows draft, in review, approved, published. Reject returns to draft with a required comment (at least 10 characters).
- **AC-21** Guards: submit needs zero failures and the entry's author; approve and reject need the Reviewer role and a person who is not the author; publish needs the Admin role, an approved entry, and checks that still pass; withdrawing to draft invalidates approval.
- **AC-22** A visible role switcher (Author, Reviewer, Admin) is labeled as a simulation. An action the current role cannot take is shown disabled with the reason in words.
- **AC-23** Every transition appends an audit entry. The audit trail is append-only; no function removes or rewrites entries.
- **AC-24** An admin can deprecate a published capability only by naming an existing published replacement.

### Gaps
- **AC-25** The Gaps view lists domains with no stable capability, published entries whose review is stale, and deprecated entries with no valid replacement, each linked to the entry.

### Routing, safety, quality
- **AC-26** Every view has a deep link (hash route). Back and forward work. An unknown route shows a not-found message with a way home.
- **AC-27** The app makes no network requests after load and needs no account, key or paid service.
- **AC-28** Synthetic data and the role simulation are labeled on screen and in the README.
- **AC-29** User-entered text is never interpreted as HTML (probe test).
- **AC-30** An automated axe audit (WCAG 2.x A and AA) reports zero violations in each view and in the editor with failing checks. Every action works by keyboard with a visible focus ring. View changes move focus and are announced. Status is never conveyed by color alone. Measured text contrast is at least 4.5:1.
- **AC-31** No horizontal page scroll at 320 px and 375 px wide.
- **AC-32** `npm test`, `npm run typecheck` and `npm run build` pass locally and in CI. README, ARCHITECTURE, DECISIONS and VERIFICATION exist. The app is live on GitHub Pages.

## Definition of done
All 32 criteria met or explicitly recorded as not met in `VERIFICATION.md` with the reason. The portfolio is updated with the demo link and case study only after this.

## The front page (added 2026-12-24, now at `second-version/`)
The criteria above are for the first version. These are for the new design. Tests are in `tests/replies.test.ts`, `tests/question-box.test.ts` and `e2e-prototype/experience.spec.ts`.

- **FP-01** Only a gap listed in `GAPS` says "Nobody wrote that down", on the page, in the spoken message and in the record. Any other miss says "I couldn't find that."
- **FP-02** A miss shows up to three source lines headed "These may not answer it." They are never given as an answer. A replaced line is shown with the line that replaced it.
- **FP-03** When nothing is related, the reply offers a question that works.
- **FP-04** The page, the spoken message and the record agree for all five replies.
- **FP-05** No question in any test set gets an answer to a different question.
- **FP-06** At least three of the four starter questions give a real answer. One with no result on file is called a gap before it is pressed. This replaces two starters that led to "No result is on file yet."
- **FP-07** The first screen says whose demo it is and what it shows, with a link to the case study. The first question stays on the screen at 345 by 647. The sentence is on the first step only. It is the one exception to the rule that no line wraps at 390px: it may take three lines.
- **FP-08** No sideways scroll and no axe violations for every reply at 320, 345, 390 and 1280px.

## A new document arrives (added 2026-12-25)
The second path, at `#new-document`. Tests are in `tests/authoring.test.ts` and `e2e-prototype/authoring.spec.ts`.

- **NK-01** No proposed fact affects any answer until it is approved. Checked with every question in every test set.
- **NK-02** A fact with no source line can't be approved, whatever is pressed.
- **NK-03** Every changed answer names the fact, the source line and the approval that changed it.
- **NK-04** Rejecting everything leaves every answer exactly as it was.
- **NK-05** Keeping both facts shows the disagreement in the answer. A replaced fact stays in the history.
- **NK-06** Undoing a decision gives back the earlier answer. The history keeps both steps.
- **NK-07** Editing and rejecting need a reason of at least 10 characters.
- **NK-08** With everything approved, one gap closes and one stays open, and the page says so.
- **NK-09** The page says the facts were prepared for the demo and not extracted by AI, and that the two roles are made up.
- **NK-10** A reload clears every decision. Nothing is stored or sent. Nothing decided here reaches the first three steps.
- **NK-11** Every screen fits with no axe violations at 320, 345, 390 and 1280px, the whole path works by keyboard, and every decision is announced.

## The front page is a menu (added 2026-12-25)
Tests are in `tests/menu.test.ts` and `e2e-menu/menu.spec.ts`.

- **MN-01** The leader's question is on the first, second and last screens, in the same words.
- **MN-02** Every trust label gives its reason. "High" is only used where the reason holds up: a file whose name or contents doubt it can't have it.
- **MN-03** The pile says which file is the right one and keeps its answer back. The menu gives the answer and what made the test fair: stores were picked at random. Its page also says the gap was bigger than luck usually makes.
- **MN-04** Picking a question the leader didn't ask is allowed. The next two screens say that neither file covers the coupon, and Back leads to picking again.
- **MN-05** Pressing anything on the menu says how far to trust it, where it stops and who to ask. The wrong thing also says why it isn't the answer. The menu stays open.
- **MN-06** The last screen gives the answer, why to believe it, and the same file before and after: its old name and what the hunt took, its new name and what the menu took. The counts are what the visitor did, even when the menu took more presses.
- **MN-07** A visit that starts from a link or a reload isn't told about a hunt. Nothing is known about it.
- **MN-08** At most 75 words on a screen, and 95 with something opened. On the menu, 105 with something pressed and 155 with the answer. The links to the earlier version and the other apps aren't counted.
- **MN-09** No sideways scroll and no axe violations at 320, 375, 390, 768 and 1280px. Whatever is pressed, its result is in sight.
- **MN-10** The pile and the question screen agree: the survey and the coupon test are both about whether something made a difference, and only the coupon test answers the question.
- **MN-11** The answer shows the line behind it, the role that wrote it and its date, and says they're made up.
- **MN-12** What's missing leads to what the author would do next, never worded as done.
- **MN-13** The last screen links to the question box and to the new document in the second version, and says it has a different made-up company.
- **MN-14** At 345px the first heading starts within 155px of the top, on both versions.
- **MN-15** At 345px wide the menu is under 1,000px tall when it opens and under 1,950px with the answer. The trust rating, the limit and who to ask stay in the open.
