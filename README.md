# The Storyteller's Survival Guide

A private helper for one Storyteller running in-person games of Blood on the Clocktower. It looks like an old book:
ribbons along the top for Setup, Night, Day, Notes, Characters, Scripts, Sets, Read aloud, Quiz and Past games, the player
circle on the left page and the work on the right. It runs the night order, tracks poison, drunkenness and deaths,
records nominations and votes, keeps notes, prints player sheets and quizzes you on the rules. It never decides for
you: when the rules leave a choice open it says "Storyteller decides".

Everything is stored in the browser (IndexedDB). Nothing is sent anywhere: no accounts, no analytics, no requests to
other sites. The site works offline once loaded and can be installed as an app on a Chromebook.

> Unofficial fan-made tool. Not affiliated with or endorsed by The Pandemonium Institute. Blood on the Clocktower is a
> trademark of Steven Medway and The Pandemonium Institute.

It is free and follows The Pandemonium Institute's community content policy: no app store, and the Community Created
Content logo is shown in Settings and on printed sheets.

## Run it

Node 24 or newer.

```bash
npm install
npm run dev        # http://localhost:5190
npm run build      # type-check and production build in dist/
npm run preview    # the built site at http://localhost:5191
```

The owner's own data (starter data, sounds) lives in `private/`, which git ignores. Load
`private/starter-data.json` from Settings, "Import starter data". Past games are not imported: history starts with
the first game recorded in the site.

## Test it

```bash
npm run check          # type-check, lint, unit tests, quiz bank validation and the privacy check
npm test               # unit tests only (Vitest)
npm run test:e2e       # screen tests in Chrome (Playwright), against the production build
npm run snap           # screenshots of every tab in both themes into screenshots/
npm run validate-quiz  # the quiz bank's rules (boards, sources, levels, coverage)
npm run check-private  # fails if anything from private/ is in tracked files or dist/
npm run check-wiki-links            # wiki links are well formed
npm run check-wiki-links -- --online # and every page exists (slow; contacts the wiki)
npm run update-data    # fetch the latest official character data
```

The screen tests play three full games (Trouble Brewing with 8, Bad Moon Rising with 12, Sects & Violets with 10),
set up games for 5 and 15 players, reload in the middle of a night step, use every tab offline, take screenshots at
1366×650, 1280×720 and 1920×1080 in both themes, check colour contrast and keyboard use, and time the first load on a
slowed-down CPU.

## Deploy it

`.github/workflows/deploy.yml` checks, tests and builds the site, then publishes `dist/` to GitHub Pages on every push
to `main`. Once, in the repository on GitHub: Settings → Pages → Source: **GitHub Actions**. The site uses hash
routing and relative paths, so it works from any Pages address.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `1` to `9`, then `0` | Switch ribbon |
| `N` | Jot it down |
| `Enter` | Finish the current step |
| `Backspace` | Previous step |
| `Space` | Pause or resume the timer or sound |
| `Ctrl+Z` | Undo |
| `Esc` | Close or open the book |
| `?` | Show the list |

Shortcuts are off while typing.

## Documentation

| File | For |
|---|---|
| [`docs/SITE_SPEC.md`](docs/SITE_SPEC.md) | The specification: the source of truth |
| [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) | Running a game night, installing, sounds, backup |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How the parts fit together |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) | Records, versions and migrations |
| [`docs/RULES_ENGINE.md`](docs/RULES_ENGINE.md) | How to add or fix a character |
| [`docs/CONTENT_GUIDE.md`](docs/CONTENT_GUIDE.md) | How to add quiz questions, texts and stories |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Choices made during the build |
| [`docs/CREDITS.md`](docs/CREDITS.md) | Data, icons, fonts and sounds |
| [`docs/BACKLOG.md`](docs/BACKLOG.md) | Ideas for later |
| [`docs/BUILD_REPORT.md`](docs/BUILD_REPORT.md) | What was built and checked |

## Project structure

One line per file. Folders depend downwards only: `app` → `features` → `ui` → `data` → `rules` → `official` /
`content` / `config` / `utils`. The rules engine imports nothing from `data` except record types from
`data/schemas`, so it runs and is tested without a database. Components never touch the database: they go through
the repositories in `src/data/`.

Other folders: `public/` (icons, bundled sounds, app icons, the community logo), `tests/unit/` (Vitest),
`tests/e2e/` (Playwright), `docs/`, `.github/workflows/`. The tables below are printed by
`npx tsx scripts/print-map.ts` from each file's top comment.

`scripts/`

| File | Job |
|---|---|
| `check-private.ts` | Fails if anything from private/ appears in files git would commit or in the built site. |
| `check-wiki-links.ts` | Checks the wiki links the site shows: one per character, and every quiz source. |
| `generate-assets.ts` | Generates the bundled sounds and app icons from code, so their license is simply this project's (recorded in docs/CREDITS.md). |
| `print-map.ts` | Prints the "Project structure" file tables for the README from each file's top comment. |
| `update-official-data.ts` | Downloads the official botc-release data, validates it, copies it into the project and prints what changed. |
| `validate-quiz.ts` | Validates the quiz bank. |

`src/`

| File | Job |
|---|---|
| `main.tsx` | Entry point: fonts, theme tokens, the service worker and the app. |

`src/app/`

| File | Job |
|---|---|
| `announce.tsx` | A polite live region and a short-lived message line ("Saved", "Undone"). |
| `App.tsx` | The app frame: desk, book, ribbons, cover, theme, shortcuts and the open tab. |
| `Cover.tsx` | The closed book: hides everything from passers-by. |
| `ErrorBoundary.tsx` | Shows a plain message instead of a blank page if something breaks, with a way to recover. |
| `pageShortcuts.tsx` | Lets the open tab supply Enter, Backspace, Space and Undo handlers to the app-wide shortcuts. |
| `tabs.ts` | The ribbons, in order (spec section 6). |
| `useHashRoute.ts` | Hash routing: #/tab/detail. |
| `useShortcuts.ts` | Keyboard shortcuts (spec section 16). |

`src/config/`

| File | Job |
|---|---|
| `site.ts` | The site's name and storage slug, kept in one place so a rename touches one file. |
| `tuning.ts` | Every adjustable number in one place: timers, sound fades, backups and quiz scheduling. |

`src/content/`

| File | Job |
|---|---|
| `readAloud.ts` | Original generic read-aloud texts and death stories, written for this site, so it is useful before any import (spec section 13). |

`src/data/`

| File | Job |
|---|---|
| `backup.ts` | Backups: download everything, restore (merge or replace), and automatic dated backups to a chosen folder through the File System Access API (spec section 15). |
| `bundledContent.ts` | Seeds the bundled read-aloud texts and death stories once. |
| `characterSets.ts` | Character sets: create, duplicate, edit and use them in a game (spec section 7, Character sets). |
| `characterUsage.ts` | How often each character has been used in recorded games, and when last (spec section 12). |
| `database.ts` | The IndexedDB database (Dexie). |
| `gameNights.ts` | Game nights and new games: create, copy and update (spec section 7). |
| `gameSession.ts` | One game: reading its record, seats and event log, and appending events, as engine setup and events. |
| `history.ts` | Loads recorded games for the Past games tab: each game's final state, built by replaying its events. |
| `migrations.ts` | Record migrations, keyed by the version they upgrade from (spec section 15: migrations from the start). |
| `officialScripts.ts` | The three base scripts as Script records, created on first run so games can point at them. |
| `players.ts` | The list of known player names that Setup suggests (spec section 7, step 3). |
| `reminders.ts` | Which reminder notes are due now (spec section 10): "tonight", "next dawn", "next nominations" or "when this player dies". |
| `repositories.ts` | One repository per record type. |
| `repository.ts` | A generic repository over one table: the only way the app reads and writes records (spec section 3). |
| `sampleGame.ts` | A practice game with made-up names: the spec's worked example (Bad Moon Rising, 9 players). |
| `scriptJson.ts` | The official script tool's JSON: an array whose first item may be `_meta`, then character ids as strings or `{ id }` objects, plus full custom character objects (spec section 12). |
| `seatWrites.ts` | Writing a game's seats, one write at a time, so quick clicks (adding players fast) never use an out-of-date list. |
| `settingsStore.ts` | Typed app settings with defaults, stored as key-value records. |
| `starterImport.ts` | Imports the owner's starter-data.json through Settings, Import (spec section 15). |
| `useLive.ts` | A React hook that re-runs a repository query whenever the stored data changes. |

`src/data/schemas/`

| File | Job |
|---|---|
| `base.ts` | Fields every stored record shares, so sync can be added later without reshaping data (spec section 3). |
| `content.ts` | Records for scripts, character sets, house characters, character notes, read-aloud texts and checklists. |
| `game.ts` | Records for game nights, games, seats, players and the event log. |
| `notes.ts` | Records for notes and reminders taken during play (spec section 10). |
| `quiz.ts` | Records for quiz progress (spaced repetition) and flagged questions (spec section 13). |
| `settings.ts` | Records for sound files and key-value settings. |

`src/features/characters/`

| File | Job |
|---|---|
| `CharactersTab.tsx` | Characters: the library of every official character, the owner's notes, a "want to try" list, and house characters (spec section 12). |

`src/features/day/`

| File | Job |
|---|---|
| `DayAbilities.tsx` | Day abilities: quick actions for characters in play, such as a Slayer shot or Juggler guesses (spec section 9). |
| `DayTab.tsx` | Day: timer, nominations, day abilities, gossip, penalties and nightfall (spec section 9). |
| `EndOfDay.tsx` | Ending the day: confirm the execution and its effects, nightfall checks, then start the night (spec section 9). |
| `GossipLog.tsx` | Gossip log: a player's public statement in seconds: choose who said it, type, Enter (spec section 9). |
| `NominationPanel.tsx` | Nominations: nominator, nominee, warnings and special cases, then votes in clockwise order (spec section 9). |
| `Penalties.tsx` | Penalties: the Hell's Librarian punishments from the starter data. |
| `TimerCard.tsx` | The day timer card: Start/Pause, +1 and +2 minutes, Ring bell now, then nominations (spec section 9, Timer). |
| `TimerContext.tsx` | The day timer, based on clock time so a sleeping tab does not slow it (spec section 9, Timer). |

`src/features/game/`

| File | Job |
|---|---|
| `ChosenCharacters.tsx` | The chosen characters as chips, with the live count against the target and any warnings (spec section 7). |
| `DueReminders.tsx` | Reminder notes that are due now, shown above the night steps or the day page until marked done (spec section 10). |
| `EndGame.tsx` | Ending a game: the winner, how it ended, and an optional reflection (spec section 14). |
| `GameContext.tsx` | The current game, shared by Setup, Night, Day and Notes: its records, engine state and actions. |
| `GameLeftPage.tsx` | The left page on Setup, Night, Day and Notes: the player circle with the phase in the middle. |
| `NoGame.tsx` | What a game page shows when there is no game, or the game is in another phase. |
| `PlayerPanel.tsx` | A player's panel: character, status, effects and tags, with manual corrections (spec section 6 and 11). |
| `PromptCards.tsx` | Prompts the engine raises (a death reaction, a possible win). |
| `ReminderText.tsx` | Official reminder text with *INFO* tokens and :reminder: marks rendered properly (spec section 5). |
| `SetupDetails.tsx` | The setup questions each chosen character needs, for a character set or a game (spec section 7, Details to ask for). |
| `useScriptCharacters.ts` | The script a setup uses and its character ids, for character sets and games (spec section 7). |

`src/features/night/`

| File | Job |
|---|---|
| `DawnPanel.tsx` | Dawn: who died and why, confirm or change, a death story, then Start the day (spec section 8, Dawn). |
| `NightTab.tsx` | Night: the player circle on the left, tonight's list on the right (spec section 8). |
| `ShowCardOverlay.tsx` | Full-screen cards the owner can turn the laptop around to show (spec section 8, Show to player). |
| `StepCard.tsx` | The current step, opened in place as a large card (spec section 8, A step card). |
| `StepRow.tsx` | One line in tonight's list: finished steps are soft with a tick and a short result; later ones are a preview. |
| `useStepDrafts.ts` | Half-made step choices, kept in local storage so a reload in the middle of a step loses nothing (spec section 16). |

`src/features/notes/`

| File | Job |
|---|---|
| `JotBox.tsx` | Jot it down: type, press Enter, done. |
| `JotDialog.tsx` | Jot it down from tabs that do not show the box: N opens this small dialog. |
| `NotesTab.tsx` | Notes: every note in time order, or one player's story. |

`src/features/past/`

| File | Job |
|---|---|
| `PastGamesTab.tsx` | Past games: game nights by date, a full replay of each game, player, character and script stats, and moments (spec section 14). |

`src/features/quiz/`

| File | Job |
|---|---|
| `BoardCharacters.tsx` | The characters on a quiz board with their ability text, like the words printed on a real token (spec section 13, Quiz). |
| `CharacterChooser.tsx` | Picks specific characters to be quizzed on (spec section 13, Quiz). |
| `QuestionView.tsx` | The right page during a quiz: the question about the board, the options, then the explanation and source (spec section 13, Quiz). |
| `QuizBoard.tsx` | The left page during a quiz: the question's grimoire, with the players it is about highlighted once answered. |
| `QuizFlags.tsx` | Flagging quiz questions: the flag form after an answer, and the list of flagged questions with export (spec section 13, Quiz). |
| `QuizProgress.tsx` | Progress for the chosen questions: how many seen, answers right, due again and weak characters (spec section 13). |
| `quizSession.ts` | The state of a quiz in progress and the questions it draws from (spec section 13, Quiz). |
| `QuizTab.tsx` | The Quiz tab: choose what to practise and how hard, then answer questions about a grimoire board (spec section 13, Quiz). |

`src/features/readAloud/`

| File | Job |
|---|---|
| `DeathStories.tsx` | Death stories for one kind of night (nobody died, one, several, someone came back): add, edit, hide and delete (spec section 13). |
| `ReadAloudTab.tsx` | Read aloud: speeches, themes and teaching guides in large type, a queue for tonight, blanks filled from the game, and death stories (spec section 13). |

`src/features/scripts/`

| File | Job |
|---|---|
| `PrintSheet.tsx` | The printable player sheet: icons, abilities, jinxes, house-rule text, script name and the Community Created Content logo, on Letter or A4, clean in black and white (spec sections 4 and 12). |
| `ScriptsTab.tsx` | Scripts: the library, a builder with counts, warnings and night order, script tool JSON import/export, and a printable player sheet (spec section 12). |

`src/features/sets/`

| File | Job |
|---|---|
| `CharacterPicker.tsx` | Choose characters: a grid grouped by type with icon, name, and ability on hover or focus (spec section 7, Character sets). |
| `SetEditor.tsx` | One character set: its name, script, player count, characters, details before dealing and notes (spec section 7). |
| `setFacts.ts` | A short description of a character set for lists: player count, plays and flags (spec section 7). |
| `SetsTab.tsx` | Sets: the list of character sets, with filters, and the open set's editor (spec section 7, Character sets). |
| `SetupNumberFields.tsx` | The numbers some characters need at setup: extra Village Idiots, the Xaan's X and Legion (spec section 7). |

`src/features/settings/`

| File | Job |
|---|---|
| `AboutCard.tsx` | The Settings about card: the community logo and the disclaimer (spec section 4). |
| `BackupCard.tsx` | The Settings card for backups: folder, download and restore (spec section 15). |
| `HelpCard.tsx` | The Settings help card: a short overview, the user guide and the shortcut list (spec sections 16 and 6). |
| `SettingsCard.tsx` | One titled card on the Settings page. |
| `SettingsTab.tsx` | The Settings page: its layout plus the small look, timer, sound and practice game cards (spec sections 6 and 15). |
| `StarterImportCard.tsx` | The Settings card that previews and imports the owner's starter data (spec section 15). |

`src/features/setup/`

| File | Job |
|---|---|
| `DrawPanel.tsx` | Who drew what: pick a seat, then the token that player drew (spec section 7, step 4). |
| `GameSetupSections.tsx` | The setup steps for one game (spec section 7, New game steps), then "Start the first night". |
| `NightSection.tsx` | Before people arrive: the checklist, tonight's announcements and the opening theme (spec section 7). |
| `SeatEditor.tsx` | Players and seats: add names, reorder by dragging or arrows, copy from the previous game (spec section 7, step 3). |
| `SetChoice.tsx` | Setup step 1: pick the character set this game uses, and see what it holds (spec section 7, step 1). |
| `SetupTab.tsx` | Setup: game nights and new games. |
| `ZenomancerGoals.tsx` | Zenomancer goal picker (spec section 15, starter data). |

`src/features/sound/`

| File | Job |
|---|---|
| `audioEngine.ts` | Web Audio playback: seamless loops with a short crossfade, separate volumes, fades, and a bell (spec section 15). |
| `SoundContext.tsx` | Sound for the whole app: owner files from Settings, or the bundled generated sounds. |
| `TurnOnSound.tsx` | Browsers block sound until the first click. |

`src/official/`

| File | Job |
|---|---|
| `editions.ts` | Edition names and the character lists of the three base scripts. |
| `icons.ts` | Character icon paths, choosing the good or evil version where one exists. |
| `jinxes.ts` | Jinx lookup between pairs of characters, in either order. |
| `nightOrder.ts` | Night order from nightsheet.json, including the special dusk, minion info, demon info and dawn entries. |
| `reminderText.ts` | Splits official reminder text into plain text, *INFO TOKEN* and :reminder: parts for rendering. |
| `roles.ts` | Read-only lookup of the bundled official characters. |
| `schemas.ts` | Zod schemas for the official botc-release data files (roles, jinxes, night sheet). |
| `wiki.ts` | Wiki links for characters, with an override map for names that do not follow the usual pattern. |

`src/privacy/`

| File | Job |
|---|---|
| `privateCheck.ts` | Finds private content in files that would be committed or built (spec section 2, Privacy). |

`src/rules/`

| File | Job |
|---|---|
| `describeEvent.ts` | Plain-language lines for the replay (spec section 14). |
| `events.ts` | The events a game is built from. |
| `phase.ts` | Phase arithmetic and labels such as "Night the second". |
| `stats.ts` | Statistics for the Past games tab (spec section 14). |
| `types.ts` | Core types of the rules engine: phases, players, effects and the derived game state (spec section 11). |
| `victory.ts` | Win prompts: the site never ends a game itself; it asks (spec section 11). |

`src/rules/characters/`

| File | Job |
|---|---|
| `deathPrompts.ts` | Helpers for reactions that fire after a death: find recent deaths and count who was alive then. |
| `demonKill.ts` | The usual Demon night: choose players who die, unless something protects them. |
| `exorcism.ts` | Whether the Exorcist stopped a Demon from waking tonight. |
| `generic.ts` | The generic module: inputs guessed from the official reminder and ability wording (spec section 11). |
| `helpers.ts` | Building blocks shared by character modules: effects, previous choices, kill findings and info answers. |
| `registry.ts` | Every full-help character module, looked up by character id (spec section 11). |
| `types.ts` | The contract every character module follows (spec section 11: one module per full-help character). |

`src/rules/characters/bmr/`: one module per character (25 files), named by character id.

`src/rules/characters/snv/`: one module per character (25 files), named by character id.

`src/rules/characters/special/`

| File | Job |
|---|---|
| `infoSteps.ts` | First-night Minion and Demon information (nightsheet entries minioninfo and demoninfo), 7 or more players. |

`src/rules/characters/tb/`: one module per character (23 files), named by character id.

`src/rules/day/`

| File | Job |
|---|---|
| `execution.ts` | What an execution would do: whether the player dies, and what follows (spec section 9: ending the day). |
| `nightfall.ts` | Nightfall: what changed today, and the event that starts the night (spec section 9). |
| `nominationChecks.ts` | Special cases when a nomination is made: Virgin, Witch, Butler, Traveller exile (spec section 9). |
| `votes.ts` | Vote counting: votes needed, who is about to die, and ghost votes (spec section 9). |

`src/rules/night/`

| File | Job |
|---|---|
| `buildSteps.ts` | Builds tonight's list from the official night order for the characters in play (spec section 8). |
| `completeStep.ts` | Turns a finished step into events: the step record plus the effects its ability causes. |
| `dawn.ts` | The dawn summary: who died tonight, deaths still to confirm, and the events for starting the day (spec section 8). |
| `falseInfo.ts` | Works out whether the information the owner entered on a step differs from the truth, so the "I showed false information" tick fills itself in (spec section 8, information characters; the Mathematician counts these). |
| `guide.ts` | Everything the Night page shows for one step: wake line, instruction, state, findings, input, true answer. |
| `nightStep.ts` | The shape of one entry in tonight's list. |
| `stepContext.ts` | Builds the context a character module sees for one step. |

`src/rules/quiz/`

| File | Job |
|---|---|
| `bank.ts` | The quiz question bank: board questions from src/content/quiz/, each set split into easy and hard, plus board questions built from official data (spec section 13, Quiz). |
| `board.ts` | Quiz boards: a grimoire of seats written as short strings, such as "librarian\|drunk:Is The Drunk" or "imp\|!dead" (spec section 13, Quiz). |
| `fitBoard.ts` | Fits a question's board to the characters being quizzed: background seats from another set are swapped for inert characters on the chosen list, so a Sects & Violets quiz never shows a Trouble Brewing seat (spec section 13). |
| `generated.ts` | Board questions built from the official data: one hard question for each jinx (spec section 13, Question bank). |
| `names.ts` | Puts first names on a quiz board and into its text: {0} is the player in seat 0 (spec section 13, Quiz). |
| `schedule.ts` | A simple spaced repetition schedule (Leitner boxes): a miss comes back soon, each right answer waits longer. |
| `validate.ts` | Checks the question bank (spec section 13): ids, boards, seat references, options, the minimums for each set and level, base-script boards kept to their own set, an easy question for every base-script character, and a question for every official jinx. |

`src/rules/reactions/`

| File | Job |
|---|---|
| `prompts.ts` | Gathers every pending prompt: character reactions after deaths and possible wins. |

`src/rules/setup/`

| File | Job |
|---|---|
| `analysis.ts` | Live counts and warnings for the character picker (spec section 7: warnings never block). |
| `bluffs.ts` | Suggested Demon bluffs: good characters on the script that are not in play (spec section 7). |
| `counts.ts` | The player count table (spec section 7). |
| `details.ts` | The details the app must ask for at setup, per character (spec section 7, "Details to ask for"). |
| `holders.ts` | The exact tokens to put in the character holders, which is not always the in-play list (spec section 7). |
| `modifiers.ts` | Characters whose ability has square brackets: allowed changes to the counts, added together (spec section 7). |
| `scriptWarnings.ts` | Script builder checks: counts by type against the usual shape, and warnings that never block (spec section 12). |
| `setCharacters.ts` | Pure changes to a list of chosen characters, shared by character sets and games (spec section 7). |

`src/rules/state/`

| File | Job |
|---|---|
| `buildState.ts` | Replays a game's events from setup, and compares two replays to warn about what an edit changed. |
| `gameSetup.ts` | The fixed starting facts of a game: script, seats and chosen characters. |
| `initialState.ts` | Builds the game state before any event: everyone alive, alignments from their characters. |
| `reduce.ts` | Applies one event to the game state. |

`src/rules/status/`

| File | Job |
|---|---|
| `effects.ts` | Which effects are active right now: stored effects plus ones computed from character abilities. |
| `impairment.ts` | Whether a player is drunk or poisoned right now, and why (spec section 11: always give text reasons). |
| `neighbors.ts` | Seating geometry: neighbors, living neighbors, nearest of a type, and distance around the circle. |
| `players.ts` | Lookups over the players in a game state: by seat, by character, living counts. |
| `protection.ts` | Whether a player would die from a cause, with every protector in play explained (spec section 11). |
| `registration.ts` | Players who may register differently (Recluse, Spy), so the owner can be offered the choice. |
| `seatTags.ts` | Short tags shown under each seat in the player circle: Poisoned, Drunk, Safe, Dead and the owner's own tags. |
| `timeline.ts` | Questions about what happened when: deaths tonight, today's execution, votes and nominations. |

`src/ui/components/`

| File | Job |
|---|---|
| `Book.tsx` | The open book: two pages with a double line down the middle (spec section 6). |
| `Button.tsx` | The one button component: main (dark), danger (red), plain (outlined) and quiet (text only). |
| `CharacterIcon.tsx` | A character's official icon, decorative next to its name. |
| `ComboBox.tsx` | A text box with its own suggestion list in the site's style; each suggestion can be removed from the list. |
| `ConfirmDelete.tsx` | A Delete button that asks once more before it deletes, in place, with no dialog. |
| `Dialog.tsx` | A modal dialog on the native <dialog> element: focus is trapped and Esc closes it. |
| `Field.tsx` | A labelled form field. |
| `PlayerCircle.tsx` | The player circle: seats clockwise from the top, sized to fit 5 to 20 (spec section 6, Player circle). |
| `ReviewNote.tsx` | The small "check this" note on imported items that need a second look (spec section 15). |
| `Ribbons.tsx` | Navigation: cloth ribbons hanging over the top of the pages, each with a notched end (spec section 6). |
| `Section.tsx` | A numbered, collapsible section on a page. |
| `SimpleMarkdown.tsx` | Renders the small subset of Markdown the user guide uses: headings, paragraphs, lists, tables, bold and code. |
| `Warnings.tsx` | A list of warnings that never block. |

`src/utils/`

| File | Job |
|---|---|
| `blanks.ts` | Fills blanks such as [dead], [alive], [dead list], [revived], [partner] and [winner] in read-aloud text (spec section 13). |
| `empty.ts` | Shared empty values, so `useLive(...) ?? none` keeps the same reference between renders and memo hooks don't rerun. |
| `ids.ts` | Random and stable record ids. |
| `text.ts` | Small text helpers for lists and names. |
| `time.ts` | Small date and time helpers. |
