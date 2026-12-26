# Capability Atlas: acceptance criteria

The criteria for the older apps went when they did (ADR-031). They are in git at `0e685d4`.

## The menu
Tests are in `tests/menu.test.ts` and `e2e/menu.spec.ts`.

- **MN-01** The leader's question is on the first, second and last screens, in the same words.
- **MN-02** Every trust label gives its reason. "High" is only used where the reason holds up: a file whose name or contents doubt it can't have it.
- **MN-03** The pile says which file is the right one and keeps its answer back. The menu gives the answer and what made the test fair: stores were picked at random. Its page also says the gap was bigger than luck usually makes.
- **MN-04** Picking a question the leader didn't ask is allowed. The next two screens say that neither file covers the coupon, and Back leads to picking again.
- **MN-05** Pressing anything on the menu says how far to trust it, where it stops and who to ask. The wrong thing also says why it isn't the answer. The menu stays open.
- **MN-06** The last screen gives the answer, why to believe it, and the same file before and after: its old name and what the hunt took, its new name and what the menu took. The counts are what the visitor did, even when the menu took more presses.
- **MN-07** A visit that starts from a link or a reload isn't told about a hunt. Nothing is known about it.
- **MN-08** At most 75 words on a screen, and 95 with something opened. On the menu, 105 with something pressed and 155 with the answer. The links to the side paths and the other apps aren't counted.
- **MN-09** No sideways scroll and no axe violations at 320, 375, 390, 768 and 1280px. Whatever is pressed, its result is in sight.
- **MN-10** The pile and the question screen agree: the survey and the coupon test are both about whether something made a difference, and only the coupon test answers the question.
- **MN-11** The answer shows the line behind it, the role that wrote it and its date, and says they're made up.
- **MN-12** What's missing leads to what the author would do next, never worded as done.
- **MN-13** The last screen links to both side paths. No screen names another version or leads to one.
- **MN-15** At 345px wide the menu is short when it opens and with the answer, and a test holds both heights. The trust rating, the limit and who to ask stay in the open.
- **MN-14** At 345px the first heading starts within 155px of the top, on the first screen and on both side paths.

## The side paths (added 2026-12-26)
Tests are in `tests/paths.test.ts`, `e2e/menu.spec.ts` and `e2e/entry.spec.ts`.

- **SP-01** Each side path is one screen, with the same team, files, header and four steps. Back, the steps and the browser's Back all return to the menu.
- **SP-02** The question box says yes only to the leader's question. Anything else gets the thing that can help, a gap with its reason, or "I couldn't find that."
- **SP-03** What is behind each line of the new file shows before the choice. Whether it was a good call shows after.
- **SP-04** Nothing from the new file reaches a reply or the menu until both lines are decided. If the coupon test is replaced, the menu and the question box both say no, with little trust, and say a fair test said yes. If it is kept, they say a file disagreed and why the test stayed.
- **SP-05** The decisions survive a reload and a copied link. A typed question isn't put in the address.
- **SP-06** Every old address opens the matching screen, or the start.
- **SP-08** "See what an AI would read" opens on the last screen to the menu as data, matches what the screens say, stays open while the menu changes, and saves as a file.
- **SP-09** Every button at the end of the menu is one line from 320 to 1280px.
- **SP-07** At most 150 words, no sideways scroll and no axe violations at 320, 345, 390 and 1280px.
