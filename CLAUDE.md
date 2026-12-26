# The Storyteller's Survival Guide: instructions for every session

A private, offline-capable web app for one Storyteller running in-person Blood on the Clocktower games. React,
TypeScript (strict), Vite, Dexie (IndexedDB), Zod, hash routing and CSS modules, deployed to GitHub Pages.

- **Source of truth:** [`docs/SITE_SPEC.md`](docs/SITE_SPEC.md). Read the matching section before building or changing
  a feature.
- **Choices made without the owner, and why:** [`docs/DECISIONS.md`](docs/DECISIONS.md).
- **Where the build stands:** [`docs/BUILD_REPORT.md`](docs/BUILD_REPORT.md).
- **Code map:** the "Project structure" section of [`README.md`](README.md).

Rules adapted from the other projects in `C:\coderoot` (tattletrap, hedgehog-hollow, Remenor, breathing-room). Each
says where it came from: **All** every project, **HH/RE** hedgehog-hollow and Remenor, **Spec** this site's spec,
**Owner** the owner's instructions. The list of changes from those projects is at the end.

## Working rules

1. **The spec is the source of truth.** When code and spec disagree, the spec wins unless `docs/DECISIONS.md` says why
   not. Owner decisions that change the spec are applied to the spec and recorded in `DECISIONS.md`. *(All; Owner)*
2. **Never commit, push or deploy without the owner's approval.** Ask once a piece of work is finished, with the
   proposed commit message. *(Owner, HH/RE)*
3. **Never commit `private/`.** It holds the owner's starter data, sounds and anything with player names. Run
   `npm run check-private` before every commit; it also runs in `npm run check` and in CI. The one exception is the
   group's first names in `src/content/quiz/names.json`, for the quiz boards. *(Spec; Owner)*
4. **Never invent a ruling.** Character behaviour follows the official data in `src/content/official/roles.json`, then
   the wiki's "How to Run". Where they differ, follow the official text and record the difference in `DECISIONS.md`.
   When the rules leave something open, the site says "Storyteller decides". The site suggests; it never kills, wakes
   or ends anything without the owner's click. *(Spec)*
5. **Don't stop to ask about small choices.** Pick the simplest option that fits the spec and record it in
   `DECISIONS.md` with the reason. Ask with the question tool only when a choice is genuinely the owner's. *(HH; Owner)*
6. **Run the checks before saying anything is finished:** `npm run check`, plus `npm run test:e2e` after any change to
   screens. *(All)*
7. **Check screens with screenshots.** After a visual change run `npm run snap` and look at the pictures in
   `screenshots/`, in both themes. *(HH/RE)*
8. **Lock versions.** Exact versions in `package.json` (`.npmrc` has `save-exact`). Upgrade a library only on purpose,
   as its own change. *(HH/RE)*
9. **The site's name lives in one place,** `siteInfo` in `src/config/site.ts`. Never put it in folder names, storage
   keys, package names or identifiers. *(HH/RE)*
10. **Privacy:** no analytics, no third-party requests, no fonts or scripts from other sites, the `noindex` meta tag
    stays. Wiki links are links only; the site never fetches them. *(Spec)*
11. **Community policy:** the site stays free, is never put in an app store, shows the Community Created Content logo
    in Settings and on printed sheets, and shows the disclaimer in `siteInfo.disclaimer` in Settings and the README.
    *(Spec)*

## Architecture rules

- **The rules engine owns the truth.** `src/rules/` is plain functions over an event log: no React, no DOM, no
  database. A game is its setup plus an ordered list of events; the state is rebuilt by replaying them, which makes
  undo, editing old events and the Past games replay the same thing. *(All: the simulation owns the truth; Spec)*
- **Components never touch the database.** They read and write through the repositories in `src/data/`. Only
  `src/data/` imports `database.ts`. *(Spec)*
- **Records are versioned.** Every record has `schemaVersion`. A change to a record's shape bumps
  `recordSchemaVersion` and adds a migration with a test. Deletes are soft (`deletedAt`) so they can be undone. *(All:
  saves are versioned; Spec)*
- **Numbers in one place:** timers, fades, backup timing and quiz scheduling live in `src/config/tuning.ts`. *(All)*
- **Data apart from code:** official characters, jinxes and night order are JSON in `src/content/official/`, updated
  only with `npm run update-data`. Quiz questions are JSON in `src/content/quiz/`. *(HH/RE)*
- **Keyboard shortcuts go through named handlers** in `src/app/useShortcuts.ts`; pages supply them through
  `pageShortcuts.tsx`. *(HH/RE: input through named actions)*
- **Shared look:** colours, spacing and type come from the tokens in `src/ui/tokens.css`, for both themes. No one-off
  colours. *(HH/RE)*

## Goal: a clean codebase of small, single-purpose files

Treat these as rules, not suggestions. *(All)*

1. **One file, one job,** describable in one short sentence without "and".
2. **Keep files small.** Aim for under ~150 lines; past ~250 lines, split by responsibility. Data tables are the
   exception.
3. **New feature, new file,** in the folder that matches its role.
4. **Split as you touch.** If a change lands in a file that already breaks rules 1 and 2, split it as part of the
   change, or note a large split in `docs/BACKLOG.md`.
5. **Folder roles and dependency direction:** `app` → `features` → `ui` → `data` → `rules` → `official` / `content` /
   `config` / `utils`.
   - `rules/` holds all game rules: night order, effects, deaths, nominations, setup checks, quiz scheduling.
   - `data/` is records, repositories, backup and import. No screens.
   - `features/` is one folder per tab, plus `game/` for what Night, Day and Notes share.
   - `ui/` is shared components with no knowledge of a particular tab.
   - `official/` reads the official data; `content/` is bundled data; `utils/` are small generic helpers.
6. **Prefer small functions** with descriptive names over long functions with section comments.
7. **Name variables for what they are for:** `nominatorSeat`, `ghostVotesUsed`. No single letters or vague names
   (`x`, `tmp`, `data`, `val`, `obj`).
8. **Keep the README map current.** When you add, move or split a file, update "Project structure" in `README.md`.

## Code style

- TypeScript `strict` with `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`, `isolatedModules`,
  target ES2022 and `moduleResolution: bundler`. *(HH/RE)*
- ESLint (`npm run lint`) with the React hooks rules; no warnings left. *(Spec; the other projects have no linter)*
- Two-space indents, single quotes, semicolons, lines up to about 120 characters. *(All)*
- A one-line comment at the top of each file saying its job, and a doc comment on exported functions naming the spec
  section they follow, e.g. `(spec section 11)`. *(All)*
- Unit tests in `tests/unit/**/*.test.ts` (Vitest, with fake-indexeddb). Screen tests in `tests/e2e/*.spec.ts`
  (Playwright, installed Chrome, against the production build on port 5191). *(HH/RE; Spec)*
- Vite uses `base: './'`, `strictPort`, dev port 5190 and preview port 5191, so it runs next to the other projects.
  *(HH/RE)*
- `.gitattributes` starts with `* text=auto eol=lf` and marks images and sound as binary. *(All)*

## Documentation rules

- **`README.md`** has "Run it", "Test it", "Deploy it", the shortcuts and a "Project structure" map. *(All)*
- **`AGENTS.md`** only points other coding agents to this file. *(HH/RE)*
- **`docs/DECISIONS.md`** records every choice made without the owner, in `Topic | Decision` tables. *(HH; Spec)*
- **Write plainly:** short sentences, everyday words, sentence-case headings, tables for lists of facts, dates as
  `2026-12-25`, Markdown wrapped at 120 characters. *(All)*

## Commit messages

Every commit message is a list of short bullet points, one per change, each saying **what** was done and **why**. No
title line or paragraphs. Start each with a verb in the past tense ("Added", "Fixed"), keep it to one line, and write
it in plain words the owner would understand. The last bullet says which docs were updated to match. *(All)*

```
- Added the Past games tab with game nights, a replay of each game, player and character stats and moments
- Fixed adding players quickly in Setup, which lost every other name
- Updated the README map, DECISIONS.md and the user guide
```

No attribution trailer: `.claude/settings.json` turns it off. *(BR, RE; Owner)*

## Checking your work

```bash
npm run check       # type-check, lint, unit tests, quiz validation, privacy check
npm run test:e2e    # Playwright screen tests (builds are served by npm run preview)
npm run snap        # screenshots of every tab in both themes into screenshots/
npm run dev         # http://localhost:5190
npm run build       # type-check + production build in dist/
```

## Changes from the other projects' rules

| Their rule | Here | Why |
|---|---|---|
| Commit after each build step (tattletrap); always ask (HH, RE) | Always ask; never push or deploy without approval | Owner |
| Electron shell, Windows app | A web app on GitHub Pages, installable as a PWA | Spec |
| Three.js, fixed simulation step, seeded randomness | Not used: no rendering loop. The engine is event-sourced instead | Spec |
| Design document never edited by the agent (tattletrap) | Owner decisions are applied to the spec and logged | Owner |
| Log AI-made content for Steam | Not needed: no store. Credits and bundled content are in `docs/CREDITS.md` | Spec |
| `PROGRESS.md` for the build state | `docs/BUILD_REPORT.md` | Spec |
| No linter | ESLint must pass with no warnings | Spec |
| Tuning numbers in many data files (HH) | One `src/config/tuning.ts` | tattletrap, BR |
| Private data rule | New: never commit `private/`, checked by a script and a test | Spec |
| Rulings | New: never invent a ruling; "Storyteller decides" | Spec |
