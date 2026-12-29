# Data model

Everything is stored in the browser, in one IndexedDB database named after `siteInfo.slug` (`storyteller-site`),
through Dexie. Schemas are Zod, in `src/data/schemas/`. Components never touch the database: they use the
repositories in `src/data/repositories.ts`.

## Fields every record has

| Field | Meaning |
|---|---|
| `id` | A string id. Random for new records; stable for imported and bundled ones (`bundled:read:welcome`), so importing twice changes nothing |
| `createdAt`, `updatedAt` | ISO times. `updatedAt` decides which copy wins when a backup is merged |
| `deletedAt` | Set by a delete, so it can be undone. Lists leave these out. `purge` removes a record for good |
| `schemaVersion` | The record's shape version. Currently `2` |

Imported records that need a second look also have `needsReview: string[]`, the reasons, shown as a small "check
this" note.

These shared fields are there so live sync could be added later without reshaping data (backlog item 3).

## Tables

| Table | Record | Main fields |
|---|---|---|
| `gameNights` | One evening of games | `date`, `announcements`, `themeTextId` (the opening speech), `checklist` ticks |
| `games` | One game | `nightId`, `number`, `scriptId`, `playerCount`, `characters` (with setup details), `demonBluffs`, `fabled`, `travellers`, `setupNumbers`, `status` (setup, playing, finished, incomplete), `result` (winner, how it ended, what went well, what to change), `startedAt`, `endedAt` |
| `seats` | A seat in a game, clockwise from 0 | `gameId`, `index`, `playerId`, `name`, `characterId`, `believedId` (what a Drunk or Lunatic thinks they are), `isTraveller`, `travellerAlignment` |
| `players` | A person, across games | `name` |
| `gameEvents` | One event in a game's log | `gameId`, `sequence`, `type`, `payload`, `batchId` (events from one action share it, so Undo removes them together) |
| `notes` | A jotted note or reminder | `gameId`, `nightId`, `phaseLabel`, `text`, `type` (moment, claim, gossip, ruling, reminder, other), `playerSeats`, `playerNames`, `reminderTrigger`, `reminderDone`, `gossipDay`, `gossipTruth`, `favorite` |
| `scripts` | A script | `name`, `author`, `characterIds`, `source` (official, owner, import), `basedOn`, `meta`, `customCharacters`, `houseRuleIds` |
| `characterSets` | A saved set of characters for a script and player count, edited in the Sets tab | `title`, `scriptId`, `playerCount`, `characters` (with the details asked before dealing), `demonBluffs`, `fabled`, `setupNumbers`, `notes`, `playedCount`, `isIdea` |
| `houseCharacters` | The owner's version of a character | `baseId`, `name`, `title`, `ability` |
| `characterNotes` | The owner's notes on a character, id `characterNote:<characterId>` | `characterId`, `text`, `wantToTry`, `owned`, `standingReminders` |
| `readAloud` | A speech | `category`, `title`, `text`, `source`, `hidden`, `favorite`, `lastUsedAt`, `queuedFor` |
| `deathStories` | A dawn death story | `when` (none, one, many, revived), `text`, `source`, `hidden`, `favorite`, `lastUsedAt` |
| `checklists` | Checklist items for a phase | `phase`, `items` |
| `quizProgress` | One question's spaced-repetition state, id `quiz:<questionId>` | `questionId`, `box`, `dueAt`, `timesCorrect`, `timesWrong`, `lastAnsweredAt` |
| `quizFlags` | The owner's flag on a question, id `flag:<questionId>` | `questionId`, `hidden`, `correctedAnswer`, `note` |
| `audioTracks` | The owner's sound for a slot | `slot` (day, night, bell), `fileName`, `mimeType`, `bytes` (a Blob) |
| `settings` | One setting or named list | `key`, `value` |

Settings (`src/data/settingsStore.ts`) include the theme, timer lengths, volumes, the night view, backup times and the
current game and night. Named lists hold the penalties and the Zenomancer goals from the starter data.

A game's state is never stored. It is rebuilt from its setup (the `games` and `seats` records) and its `gameEvents`
by the rules engine. Event payloads are the engine's event types in `src/rules/events.ts`.

## Outside IndexedDB

| Where | What |
|---|---|
| `localStorage`, `storyteller-site:drafts:<gameId>` | Half-made choices on night steps and the false-information tick, so a reload mid-step keeps them |
| The browser's file system access store | The chosen backup folder's handle |
| The service worker cache | The site's own files, for offline use |

## Versions and migrations

- `recordSchemaVersion` in `src/data/schemas/base.ts` is the current shape version: `2`.
- `src/data/migrations.ts` holds `migrations[n]`, which turns a version-`n` record into version `n + 1`. Version 2
  gives character sets an empty `setupNumbers`.
- When a record's shape changes: bump `recordSchemaVersion`, add the migration, and add a test in `tests/unit/data/`
  that migrates an old record.
- Backups record the version they were written with. Restoring migrates every record first; a record from a newer
  version of the site is refused with a message to update.
- The Dexie table layout has its own version in `database.ts`. Adding an index means a new `this.version(n)` with
  the new layout. `this.version(2)` changes no index; it runs the record migration over the stored character sets.

Version 1 has not been released, so the removal of `importedLog` from games (past games are not imported) needed no
migration: the field never reached a stored record.

## Backups

A backup is one JSON file: `{ format: 'storyteller-site-backup', version: 1, exportedAt, schemaVersion, tables }`,
with every table's records, deleted ones included. Sound files are included only when asked, as base64. Restore can
**merge** (the newer `updatedAt` wins for each record) or **replace** (every table is cleared first); either way a
backup of what was there is made first.

## Starter import

`src/data/starterImport.ts` reads `private/starter-data.json` (format `storyteller-site-starter`, version 1) into
character sets, scripts, house characters, speeches, death stories, checklists, penalties, the Zenomancer goals,
standing reminders and the "want to try" list. Ids are derived from the file's keys, so importing twice adds nothing
twice. **Past games are not imported**: `gameNights` is empty on purpose, anything in it is skipped, and the preview
says how many games were skipped.
