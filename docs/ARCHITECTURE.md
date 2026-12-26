# Architecture

How the parts of the site fit together. The file-by-file map is in the README under "Project structure".

## The shape of it

```
index.html → src/main.tsx → src/app/App.tsx
                               │
          ┌────────────────────┼─────────────────────────┐
     src/features/*        src/ui/components       src/app (cover, ribbons,
     one folder per tab    shared pieces           shortcuts, routing)
          │
          ├── src/data      records, repositories, backup, import ── Dexie (IndexedDB)
          │      │
          └── src/rules     the rules engine: pure functions over events
                 │
          src/official      the official characters, jinxes, night order (JSON in src/content/official)
```

- **Static site.** Vite builds plain files with relative paths (`base: './'`). Routing is in the hash
  (`#/night`, `#/characters/fortuneteller`), because GitHub Pages has no server-side routing.
- **Offline.** `vite-plugin-pwa` writes a service worker that precaches every file, including the character icons and
  sounds, so after the first visit everything works without a network. The manifest makes it installable.
- **No network use.** Fonts come from `@fontsource` packages in the bundle. The site makes no requests to other sites;
  wiki links are plain links.

## The rules engine (`src/rules/`)

A game is its **setup** (script, seats, who drew what, setup details) plus an ordered list of **events**: a step done,
a death, an effect, a nomination, a phase change. `buildState(setup, events)` replays them into a `GameState`: players,
alive or dead, effects such as poison and protection, nominations, phase. Nothing else holds game state.

This one idea gives several features for free:

- **Undo** removes the last batch of events and replays.
- **Editing an old step** replaces its events and replays; `describeStateChanges` says what changed as a result.
- **Past games replay** is `buildTimeline`, the state after each event.
- **Reload safety:** events are saved as they happen, so a reload rebuilds the same state. Half-made step choices are
  kept in `localStorage` by `useStepDrafts`.

Characters are **modules** (`src/rules/characters/`), one file per character with full help, looked up by id. A module
can say how its night step reads, what input it needs, its true answer, what it changes, who it would kill, whether
it wakes tonight, how it protects, and what it prompts about during the day. Characters without a module get the
generic behaviour: official reminder text, inputs that fit the ability, and manual tags. See `RULES_ENGINE.md`.

The engine **suggests**: it returns findings with action buttons ("Dot dies, unless you decide otherwise: Mark dead /
Survives"). It never applies a death, ends the game or wakes someone on its own.

Other parts of `src/rules/`: `night/` (building tonight's steps in official order, step guides, Dawn), `day/`
(nomination checks, votes needed, executions), `setup/` (counts, setup modifiers, details, bluffs, holders, script
checks), `status/` (effects, protection, registration, deaths over time), `reactions/` (prompts such as "the Imp
killed itself"), `quiz/` (the bank, validation, spaced repetition) and `stats.ts` (Past games).

## Data (`src/data/`)

- `database.ts` is the Dexie database. **Only `src/data/` imports it.**
- `repository.ts` is a generic repository over one table: create, update, soft delete, restore, list, where, get,
  purge. Every record is checked with its Zod schema when written, and records from a backup are migrated before they are written.
- `repositories.ts` has one repository per record type. Components use these.
- `useLive` re-runs a query when the database changes (Dexie live queries), so screens update by themselves.
- `gameSession.ts` turns a game's records into engine setup and events, and appends events.
- `backup.ts` writes and restores whole-database backups, including the automatic folder backups.
- `starterImport.ts` reads the owner's `starter-data.json` into records.
- `settingsStore.ts` keeps settings and named lists (penalties, Zenomancer goals) as key-value records.

See `DATA_MODEL.md` for the records.

## Screens (`src/features/`, `src/ui/`, `src/app/`)

- `App.tsx` draws the desk, the book, the ribbons and the corner buttons, loads each tab lazily, applies the theme and
  shows the cover.
- Each tab is a folder in `src/features/`. Night, Day and Notes share `features/game/`: the game context (current
  game, state and dispatch), the player circle page, the player panel, prompt cards, due reminders and the End of game
  dialog.
- `src/ui/components/` holds pieces used by several tabs: the book pages, player circle, dialog, buttons, fields,
  sections, warnings, character icons.
- Colours, type and spacing are CSS variables in `src/ui/tokens.css`, with a light and a dark set. "Dark at night"
  switches with the game phase.
- Shortcuts are handled once in `useShortcuts.ts`; the open page supplies its own Enter, Backspace, Space and Undo
  handlers through `pageShortcuts.tsx`.

## Sound and timers

`features/sound/audioEngine.ts` plays three slots (day, night, bell) with Web Audio: looping with a short crossfade,
separate volumes, fades, and only one of day or night at a time. The owner's files are stored in IndexedDB; until then
bundled generated sounds play. `features/day/TimerContext.tsx` runs the day and group-talk timers, shared by the Day
tab and the cover.

## Tests

- `tests/unit/` (Vitest, `fake-indexeddb`): the rules for each script, the worked example, setup checks, data and
  import, backup, scripts, the quiz bank, stats, reminders and the privacy check.
- `tests/e2e/` (Playwright, installed Chrome, the production build): three full games, setup at 5 and 15 players,
  reload mid-night, offline, screenshots in both themes at three sizes, contrast, keyboard, performance.

## Build and deploy

`npm run build` type-checks and builds `dist/`. `.github/workflows/deploy.yml` runs every check and the screen tests,
then publishes `dist/` to GitHub Pages. `scripts/check-private.ts` fails the build if anything from `private/` appears
in tracked files or `dist/`.
