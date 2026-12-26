# Capability Atlas

**A team does good work and nobody can see what it offers. Turn what it knows into a menu: what it can do, where it stops, and who to ask.**

- **Try it:** https://jesseliebman.github.io/capability-atlas/
- **The second version,** where you ask a question and see who said the answer: https://jesseliebman.github.io/capability-atlas/second-version/
- **See a gap get filled:** https://jesseliebman.github.io/capability-atlas/second-version/#new-document. A new document arrives, you decide which facts to believe, and the same questions are asked again.
- **The first version,** where pages get written, checked, approved and published: https://jesseliebman.github.io/capability-atlas/first-version/

> Fictional companies and synthetic data only. Roles are a labeled simulation: there is no sign-in, no backend, and nothing is saved. No employer code, data, or branding.

Four screens: a pile of files, the question somebody asks, the page that answers it, and the whole menu. It is based on a problem the author has seen: teams whose work nobody could find in one place. The files shown are made up.

The second version is for the person with a question. The first version is for the people who write and approve the answers.

## What the first version does
Teams rarely know what other teams can do for them, how to ask, or what to expect. The Atlas answers with three ideas:
1. **Discover.** Search and filter 13 published capabilities. Counts beside each filter are exact. Stale reviews and deprecations are stated in words.
2. **Read and try.** Every capability is the same template, in the same order. Three have a live sample you can run, and each shows how the answer was worked out.
3. **Publish with checks.** A new page is authored in a template editor with 15 readiness checks that update as you type. Failures block submission. Review, approval and publishing need different roles, the author cannot review their own entry, and every step goes into an audit trail.

There is also a **Gaps** view: domains with no stable capability, pages not reviewed in 180 days, and deprecated pages with no live replacement.

## Try the first version (about 3 minutes)
1. Search "delivery", open *Delivery slot estimator*, and change the sample's inputs. Enter hour 25 to see validation.
2. Go to **Workbench**, choose *New capability from template*, and fix the failing checks until submit unlocks.
3. Submit. As **Author**, notice Approve is disabled and says why. Switch to **Reviewer**, reject with a short comment (it is refused), then with a real one.
4. Switch back, resubmit, approve as Reviewer, publish as **Admin**. It now appears in Discover with its full audit trail. Export it as Markdown or JSON.

## Run locally (Node 22+)
```powershell
npm install
npm run dev        # the front page (also dev:second-version and dev:first-version)
npm test           # core logic and UI journey tests, including an axe accessibility audit
npm run typecheck
npm run build      # all three apps in dist/, checked
npm run e2e        # real-browser tests of the production build, all three apps (uses your installed Chrome; E2E_CHANNEL=msedge for Edge, E2E_BROWSER=firefox or webkit)
```

## How it is built
Static TypeScript, Vite, Vitest. No runtime dependencies. A pure, DOM-free core (`src/core`: types, validation, workflow state machine, search, widgets, export) and a thin UI (`src/ui`) that builds DOM with text nodes only. See [ARCHITECTURE](docs/ARCHITECTURE.md), [DECISIONS](docs/DECISIONS.md), the [acceptance criteria](docs/ACCEPTANCE_CRITERIA.md) written before the code, and the [verification log](docs/VERIFICATION.md).

## Three versions, one build

The front page is the menu. The earlier versions are kept whole at `second-version/` and `first-version/`, and old links to their pages still work. Why, and what each one does: [docs/MENU.md](docs/MENU.md) and [docs/PROTOTYPE_EXPERIENCE.md](docs/PROTOTYPE_EXPERIENCE.md).

## Copyright
© 2026 Jesse Liebman. All rights reserved. This is a portfolio project, not open source: you're welcome to try the demo and read the code, but not to reuse it. See [LICENSE](LICENSE).

The [Overpass](prototypes/experience/OVERPASS-LICENSE.txt), [Source Serif](prototypes/experience/SOURCE-SERIF-LICENSE.txt) and [Young Serif](prototypes/menu/YOUNG-SERIF-LICENSE.txt) fonts keep their own licenses.

## What it does not do
No accounts or real authentication. No saved drafts (reload resets). No editing of published pages (only deprecation). No AI: the plain-language check is a transparent rule set, not a model. Part of a three-app portfolio: [QueryForge](https://github.com/jesseliebman/queryforge), [ProductFoundry AI](https://github.com/jesseliebman/productfoundry-ai), and this one, indexed by the [portfolio site](https://github.com/jesseliebman/jesse-liebman-portfolio).
