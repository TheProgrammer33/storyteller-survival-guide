# Build report

Where the build stands, 2026-12-25. Everything in sections 1 to 16 of the spec is built and checked. Nothing has been
committed, pushed or deployed yet: that waits for the owner's approval.

## What was built

| Phase | Built | Done-when check |
|---|---|---|
| 1. Foundation | Vite, React and TypeScript strict; ESLint; Dexie database with versioned, soft-deleted records; the book layout with ribbons, light and dark themes and "dark at night"; the cover; offline service worker and install manifest; backup to a folder, download and restore with merge or replace; official data from `botc-release` (181 characters, 131 jinxes, 377 icons); the `private/` check | Installs and works offline (screen test with the network off); both themes compared with the design pictures |
| 2. Setup | Game nights with checklists and opening speech; character picker with counts and setup modifiers; setup details (Drunk, bluffs with suggestions, shown characters, red herring and others); holders list; seating with quick add, the site's own name list and reordering; removing a game that hasn't started; who drew what; after-seating details and Zenomancer goals; character sets in their own Sets tab with Save and close, picked in Setup | Every set in the starter data loads with the right counts (unit test) |
| 3. Rules engine | Event-sourced state, effects with end times, protection, registration, deaths, the generic module and 73 full-help modules covering all three base scripts | All section 11 tests pass |
| 4. Night and Day | Night steps in official order, led by the official reminder text, with true answers, false-info notes, greyed steps with reasons and show-to-player cards; Dawn with death stories; day timer, nominations and votes, day abilities, gossip, penalties, executions; sound with crossfades | The worked example passes from setup to dawn (unit test and the full-game screen tests) |
| 5. Notes and history | Jot it down, note types, reminders that pop up at their moment, player stories; end of game; Past games with game nights, replay, player, character and script stats and moments; starter import | Importing twice adds nothing twice and adds no games (unit test) |
| 6. Characters and scripts | Character library with notes, standing reminders, owned tokens, want-to-try and house versions; script builder, checks, official JSON import and export, printed player sheets (Letter and A4) with the community logo | The official JSON round trip passes (unit test) |
| 7. Read aloud and quiz | Read-aloud texts with blanks and death stories; quiz with sources, spaced repetition and flags | The bank meets the minimums and passes the validator |
| 8. Finish | Accessibility and contrast, three screen sizes, performance, the user guide in Settings, docs, the Pages workflow | See the definition of done below |

## Quiz bank

Rewritten on 2026-12-25 at the owner's request: every question is a scenario on a grimoire, in two levels.

| Set | Easy | Hard | Total | Minimum |
|---|---|---|---|---|
| Trouble Brewing | 42 | 33 | 75 | 70, 25 hard |
| Bad Moon Rising | 48 | 32 | 80 | 70, 25 hard |
| Sects & Violets | 48 | 33 | 81 | 70, 25 hard |
| Experimental | 67 | 20 | 87 | 80, 15 hard |
| Generated from official data | 0 | 131 | 131 | one per jinx |

- 323 written questions and 131 generated (one hard question per jinx).
- 2026-12-28, from the owner's flags: removed the 21 generated night-order questions and 8 written ones that only asked
  whether a character wakes or kills on the first night; fixed the Barber and Clockmaker questions, whose boards
  changed the answer (a Fang Gu and a Vortox); reworded the Pit-Hag question; added 8 hard scenarios.
- 2026-12-28: a quiz shows only seats from the chosen characters (background seats are swapped or the question is
  skipped), and five Sects & Violets questions with an unmentioned Vortox now use the Fang Gu.
- Every Trouble Brewing, Bad Moon Rising and Sects & Violets character has at least one easy question, most have two.
- Experimental questions cover 67 of the 68 experimental characters, plus two Fabled; every official jinx has a question.
- Every board was checked by the validator: official reminder tokens only, a Demon or a reason for none, and every
  named seat on the board.
- A second pass against the official text fixed 3 questions: a Washerwoman board that had a Baron, which changes the
  Outsider count the question relied on; a Goon board with the Drunk token on the wrong player; and a Bad Moon Rising
  hard question whose answer depended on wording the text doesn't settle, replaced with a Gossip and Tea Lady one.

## Definition of done

| Check | Result |
|---|---|
| Type check, lint, unit tests and Playwright pass from a clean clone | Pass. Nothing is committed yet, so this ran on a fresh copy of exactly the files git would commit: `npm ci` then `npm run check` (100 tests pass; 2 skip because they need `private/starter-data.json`). Playwright ran on the working folder |
| Three full games (TB 8, BMR 12, SnV 10) and setup only for 5 and 15 | Pass. Each game ends through the End game dialog and is checked in the Past games replay |
| A reload in the middle of a night step loses nothing | Pass |
| Network off, every tab | Pass, after the service worker takes control |
| Screenshots at 1366×650, 1280×720 and 1920×1080, both themes | Taken by `npm run snap` (13 pages × 2 themes × 3 sizes) and looked at; fixes listed below |
| Every action by keyboard, and contrast | Pass: shortcut and focus test, WCAG AA contrast check on every page, every control has a name |
| First load under 3 s on a Chromebook profile, clicks under 100 ms | Pass: first load 0.9 to 1.1 s and clicks 20 to 44 ms over several runs, with the CPU 4× slower and a 9 Mbps network |
| No console errors | Pass: every screen test fails on a console error |
| Nothing from `private/` in git history or build output | Pass: `npm run check-private` scans every file git would commit and `dist/`. There is no git history yet |
| Live on GitHub Pages, or the remaining steps | Remaining steps below |

Latest runs: `npm run check` passed: 14 test files, 117 tests, the quiz bank is valid, no private content, no lint warnings. `npx playwright test` passed: 13 of 13, including the quiz board tests in both themes and the character picker test. `npm run check-wiki-links -- --online`:
all 181 character links exist.

## Bugs found by the tests and fixed

| Bug | Fix |
|---|---|
| Adding players quickly in Setup lost every other name | Seat writes run one at a time, and the name box clears before saving |
| A player the Imp chose was still woken later that night (Empath, Undertaker), and a killed Ravenkeeper was not woken | Later steps are greyed for a player chosen earlier tonight; Ravenkeeper and Sage wake for it |
| Reminder notes were saved with a moment but never shown at it | Due reminders now appear above the night steps and on the day page until marked done |
| Settings scrolled the whole window sideways | Hidden file inputs were positioned against the page |
| The cover could appear late after Escape, and didn't take focus | Escape before loading counts; the cover takes and returns focus |
| The corner buttons covered the end of long lists | A page-coloured background behind them and space at the end of lists |
| Long character names spilled out of small seats at 15 players | They wrap with hyphens |
| Deaths confirmed at Dawn said "Marked dead" instead of who killed them | The death records the character that caused it |

## Remaining steps for the owner

1. Approve the commits (proposed messages are in the chat).
2. Push to `origin` (`main`).
3. In the repository on GitHub: Settings, Pages, Source: **GitHub Actions**. The workflow
   `.github/workflows/deploy.yml` then checks, tests and publishes on every push to `main`.
4. Open the site on the Chromebook, install it, and import `private/starter-data.json` in Settings.

## Not verified here

| Item | Why |
|---|---|
| A real Chromebook | Tested with Chrome on Windows and a slowed-down profile |
| The owner's own sound files | `private/audio/` is empty; no sounds are bundled, so sound plays only once the owner chooses files in Settings |
| Printing on paper | Print layouts were checked in print preview only |
| The backup folder permission prompt | Chrome's folder picker can't be driven by the tests; the code paths around it are unit-tested |
| The live Pages deploy | Needs the push and the Pages setting above |
