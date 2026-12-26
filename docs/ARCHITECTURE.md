# Architecture

One static app, in `prototypes/menu/`. `npm run build` writes it to `dist/`, and that folder is what gets deployed.

```
content.ts   the six files, the three questions, and the words
ask.ts       the question box: which file can help, or that none can
arrived.ts   the new file: what it says, what was decided, and what the menu says about the coupon after that
machine.ts   the menu as data, for an AI to read
main.ts      the screens
flow.ts      the frame: steps, Back, the one button, and the address
dom.ts       builds page elements from text, never from HTML
style.css    the frame and look. menu.css has what the screens add
public/      the icon, the share picture, and the two old addresses
```

`content.ts`, `ask.ts` and `arrived.ts` have no page code, so unit tests run them directly.

## Addresses
The four steps are `#files`, `#sort/<question>`, `#page/<question>` and `#menu/<question>`. The side paths are `#ask` and `#new-file`. A ready-made question goes in as its number (`#ask/2`), and a typed one stays out. What was decided about the new file goes in as two letters, y or n, on `#new-file/yn` and on the menu as `#menu/difference+yn`. A damaged address goes back to the nearest screen that works.

A side path keeps the four steps at the top as the way back, and none of them is marked as the current one. Somebody who comes straight to a side path can still get to the menu.

## Old addresses
There used to be two older apps, at `second-version/` and `first-version/`. Each is now a small page that sends people to the matching screen, or to the start. `scripts/check-build.mjs` stops a build where one of them is missing or holds an app. The old code is in git, up to commit `0e685d4`.
