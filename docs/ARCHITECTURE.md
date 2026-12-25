# Architecture

## What the site serves

`npm run build` makes all three apps in one folder, and that folder is what gets deployed.

| Address | App | Code | Browser tests |
|---|---|---|---|
| `/` | The menu | `prototypes/menu/` | `e2e-menu/` |
| `/second-version/` | The question-and-answer app | `prototypes/experience/` | `e2e-prototype/` |
| `/first-version/` | The first version, unchanged | `src/ui/`, `index.html` | `e2e/` |

The first version shares only the DOM helper with the others. The menu also uses the second version's frame (`flow.ts`) and styles, so a change there reaches both. Links to the first version's pages used to start with `#/` at the front address; those are sent on to `first-version/`, and the second version's old addresses are sent on to `second-version/`. The menu's addresses are `#links`, `#conflict/<choice>`, `#page/<choice>` and `#map/<choice>`. The second version's addresses are `#question`, `#answer/<topic>` and `#ask/<topic>`, and a damaged one goes back to `#question`. The build's last step, `scripts/check-build.mjs`, fails if the wrong app is at the front, so a deploy stops too.

## Shape of the first version
```
src/core/   pure TypeScript, no DOM, no I/O
  types.ts      Capability, Entry, AtlasState, Check
  validate.ts   15 readiness checks (AT001..AT015), glossary, staleness, acronym detection
  workflow.ts   state machine + guards: can(state, id, action, persona) -> {allowed, reason}
  search.ts     AND search with ranking, facet filters and counts, gap analysis
  widgets.ts    three sample calculators (delivery, rate limit, rollout), pure
  export.ts     Markdown, JSON, and a validating JSON import
src/data/seed.ts   Tidewater Co-op synthetic content (15 entries)
src/ui/       thin DOM layer: el() builds nodes with text only; hash router; views
tests/        core.test.ts (logic), ui.test.ts (journey + axe in jsdom)
```

## Principles
- **State is data, transitions are functions.** Every workflow function takes a state and returns a new one or a reason it refused. Nothing mutates its input; tests assert this.
- **One function answers "may I?"** `can()` decides everything about permission and the UI renders its `reason` on the disabled control. Buttons and guards cannot drift apart.
- **One renderer for pages.** `renderCapabilityPage` draws the published page and the editor preview, so a preview is what readers get.
- **Deterministic.** A fixed reference date (2026-12-01) and a simulated clock (17 minutes per action) make staleness, audit times and tests reproducible.
- **No injection surface.** The UI never uses `innerHTML`; a test scans the source for it and for any network primitive.

## Workflow
```
draft --submit--> in_review --approve--> approved --publish--> published --deprecate--> (maturity: deprecated)
  ^                  |  reject (comment >= 10 chars)    |
  +------------------+---------- withdraw (author) -----+
```
Submit: author only, zero failing checks. Approve and reject: Reviewer role and not the author. Publish: Admin, approved, checks still passing (re-run at publish time). Deprecate: Admin, with a published, non-deprecated replacement. Only drafts are editable, so any change after approval forces a new review. The audit trail is append-only.

## Routing
Hash routes: `#/`, `#/c/<id>`, `#/work`, `#/edit/<id>`, `#/gaps`. On each view change focus moves to the heading, the title updates, and a status message is announced. The skip link focuses `main` directly because the hash is the route.

## Extending it
Real data and persistence would replace `initialAtlas()` and add a storage layer behind the same state functions. Real roles would replace the persona switch while `can()` stays the single decision point.
