# Capability Atlas

**A team does good work and nobody can see what it offers. Turn what it knows into a menu: what it can do, where it stops, and who to ask.**

**Try it:** https://jesseliebman.github.io/capability-atlas/

> The files, people and numbers are made up. No employer code, data, or branding. There is no sign-in, no backend, and nothing is saved.

It is based on a problem the author has seen: teams whose work nobody could find in one place.

## The four steps
1. **Pile.** A leader asks a question. Hunt for the answer in six badly named files.
2. **Question.** Sort the same files by what people ask.
3. **Answer.** For each one: how ready it is, how far to trust it, where it stops, who to ask.
4. **Menu.** Everything in one place. Find the leader's answer in one press.

## Two more things to do with the menu
- **[Ask it your own question](https://jesseliebman.github.io/capability-atlas/#ask).** It points to the thing that can help, or says that nothing can.
- **[See a new file fill a gap](https://jesseliebman.github.io/capability-atlas/#new-file).** The file says two things. One answers a question nothing else could. The other disagrees with the menu, so you decide which source to believe, and the menu says which one won.

Both are one screen, use the same team and files, and lead back to the menu. Under them, "See what an AI would read" opens the same menu as data. No AI is connected.

## Run locally (Node 22+)
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run typecheck
npm run build      # the site in dist/, checked
npm run e2e        # real-browser tests of the production build (uses your installed Chrome; E2E_CHANNEL=msedge for Edge, E2E_BROWSER=firefox or webkit)
```

## How it is built
Static TypeScript, Vite, Vitest. No runtime dependencies and no AI: the question box is a short list of words. See [what each screen is for](docs/MENU.md), [ARCHITECTURE](docs/ARCHITECTURE.md), [DECISIONS](docs/DECISIONS.md), the [acceptance criteria](docs/ACCEPTANCE_CRITERIA.md) and the [verification log](docs/VERIFICATION.md).

## Copyright
© 2026 Jesse Liebman. All rights reserved. This is a portfolio project, not open source: you're welcome to try the demo and read the code, but not to reuse it. See [LICENSE](LICENSE).

The [Overpass](prototypes/menu/OVERPASS-LICENSE.txt), [Source Serif](prototypes/menu/SOURCE-SERIF-LICENSE.txt) and [Young Serif](prototypes/menu/YOUNG-SERIF-LICENSE.txt) fonts keep their own licenses.

Part of a three-app portfolio: [QueryForge](https://github.com/jesseliebman/queryforge), [ProductFoundry](https://github.com/jesseliebman/productfoundry-ai), and this one, indexed by the [portfolio site](https://github.com/jesseliebman/jesse-liebman-portfolio).
