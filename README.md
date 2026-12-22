# Capability Atlas

Make a capability **findable, readable, trustworthy, and safe to publish.** A demo of capability discovery, templated pages with live samples, and a gated publishing workflow.

> **Live demo:** https://jesseliebman.github.io/capability-atlas/
> Fictional company (Tidewater Co-op) and synthetic data only. Roles are a labeled simulation: there is no sign-in, no backend, and nothing is saved. No employer code, data, or branding.

## What it shows
Teams rarely know what other teams can do for them, how to ask, or what to expect. The Atlas answers with three ideas:
1. **Discover.** Search and filter 13 published capabilities. Counts beside each filter are exact. Stale reviews and deprecations are stated in words.
2. **Read and try.** Every capability is the same template, in the same order. Three have a live sample you can run, and each shows how the answer was worked out.
3. **Publish with checks.** A new page is authored in a template editor with 15 readiness checks that update as you type. Failures block submission. Review, approval and publishing need different roles, the author cannot review their own entry, and every step goes into an audit trail.

There is also a **Gaps** view: domains with no stable capability, pages not reviewed in 180 days, and deprecated pages with no live replacement.

## Try it (about 3 minutes)
1. Search "delivery", open *Delivery slot estimator*, and change the sample's inputs. Enter hour 25 to see validation.
2. Go to **Workbench**, choose *New capability from template*, and fix the failing checks until submit unlocks.
3. Submit. As **Author**, notice Approve is disabled and says why. Switch to **Reviewer**, reject with a short comment (it is refused), then with a real one.
4. Switch back, resubmit, approve as Reviewer, publish as **Admin**. It now appears in Discover with its full audit trail. Export it as Markdown or JSON.

## Run locally (Node 22+)
```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # core logic and UI journey tests, including an axe accessibility audit
npm run typecheck
npm run build      # static site in dist/
npm run e2e        # 23 real-browser tests of the production build (uses your installed Chrome; E2E_CHANNEL=msedge for Edge)
```

## How it is built
Static TypeScript, Vite, Vitest. No runtime dependencies. A pure, DOM-free core (`src/core`: types, validation, workflow state machine, search, widgets, export) and a thin UI (`src/ui`) that builds DOM with text nodes only. See [ARCHITECTURE](docs/ARCHITECTURE.md), [DECISIONS](docs/DECISIONS.md), the [acceptance criteria](docs/ACCEPTANCE_CRITERIA.md) written before the code, and the [verification log](docs/VERIFICATION.md).

## Experience prototype

A proposed homepage design, kept out of the live build: `npm run prototype`. See [docs/PROTOTYPE_EXPERIENCE.md](docs/PROTOTYPE_EXPERIENCE.md).

## What it does not do
No accounts or real authentication. No saved drafts (reload resets). No editing of published pages (only deprecation). No AI: the plain-language check is a transparent rule set, not a model. Part of a three-app portfolio: [QueryForge](https://github.com/jesseliebman/queryforge), [ProductFoundry AI](https://github.com/jesseliebman/productfoundry-ai), and this one, indexed by the [portfolio site](https://github.com/jesseliebman/jesse-liebman-portfolio).
