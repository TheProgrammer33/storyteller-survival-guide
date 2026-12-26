# Credits

> Unofficial fan-made tool. Not affiliated with or endorsed by The Pandemonium Institute. Blood on the Clocktower is a
> trademark of Steven Medway and The Pandemonium Institute.

| What | Source | Terms |
|---|---|---|
| Characters, abilities, reminders, night order, jinxes | The Pandemonium Institute, [`botc-release`](https://github.com/ThePandemoniumInstitute/botc-release), commit recorded in `src/content/official/source.json` | Used under The Pandemonium Institute's community content policy and the terms in that repository. Copied by `npm run update-data` |
| Character icons (`public/icons/`) | The same repository, `resources/characters/` | As above |
| Community Created Content logo (`public/community/`) | The same repository, `resources/community/` | Shown in Settings and on printed sheets, as the community policy asks |
| Character wiki links | [wiki.bloodontheclocktower.com](https://wiki.bloodontheclocktower.com/) | Links only; nothing is copied or fetched by the site |
| Fonts: Alegreya, IM Fell English, IM Fell English SC | Google Fonts, bundled through the `@fontsource` packages | SIL Open Font License 1.1 |
| Bundled sounds (`public/sounds/day.wav`, `night.wav`, `bell.wav`) | Generated from code by `scripts/generate-assets.ts` | This project's own; no outside recordings |
| App icons (`public/app-icon*`) | Generated from code by `scripts/generate-assets.ts` | This project's own |
| Bundled read-aloud texts and death stories (`src/content/readAloud.ts`) | Written for this site | This project's own |
| Quiz questions (`src/content/quiz/`) | Written for this site from the official ability and jinx text; generated questions are built from the official data | Each question links to its wiki sources |
| The owner's speeches, stories, sets and sounds | The owner, loaded from `private/` | Never committed or published |

Software: React, Vite, vite-plugin-pwa, TypeScript, Dexie, Zod, Vitest, Playwright, ESLint and fake-indexeddb, under
their own open-source licences (see `package.json` for exact versions).
