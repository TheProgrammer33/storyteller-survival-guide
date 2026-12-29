# Content guide

How to add quiz questions, read-aloud texts and death stories.

## Quiz questions

Written questions are JSON, one file per set, in `src/content/quiz/`: `tb.json`, `bmr.json`, `snv.json` and
`experimental.json`. Each file has an `easy` list (what each character does) and a `hard` list (tricky situations).
Every question is a scenario on a grimoire.

```json
{
  "id": "tb-h-monk-imp",
  "about": ["monk", "imp"],
  "board": ["monk", "chef|monk:Safe", "imp", "empath", "poisoner", "soldier", "virgin"],
  "q": "Tonight {0}, the Monk, protects {1}. The Imp chooses {1}. What happens?",
  "options": ["Nobody dies", "{1} dies", "{0} dies instead"],
  "answer": 0,
  "show": [0, 1, 2],
  "why": "The Monk's protection stops the Demon from killing {1} tonight."
}
```

| Field | Rule |
|---|---|
| `id` | Unique, starting with the set and level (`tb-e-`, `tb-h-`, `bmr-`, `snv-`, `exp-`) |
| `about` | Every character the question needs. It is only asked when all of them are in the chosen source, and each must be on the board (Fabled excepted). Other seats from outside the chosen script are swapped for harmless characters at quiz time (`src/rules/quiz/fitBoard.ts`), or the question is skipped. A quiz on picked characters uses every question about at least one of them, on its original board |
| `board` | 5 to 15 seats, clockwise, written as `character` then any of: `!dead`, `!novote` (dead, ghost vote used), `!evil` or `!good` (alignment other than usual), `owner:Reminder` (a reminder token from that character) |
| `q`, `options`, `why` | `{0}`, `{1}`… stand for the player in that seat. Names come from `names.json` |
| `options` | 2 to 4, all different |
| `answer` | The index of the right option |
| `show` | The seats highlighted after answering |
| `sources` | Optional. Defaults to the wiki pages of the `about` characters |
| `stated` | Optional. `true` when the official text says it outright; otherwise the basis is `derived` |

Reminder tokens must be one of that character's official reminders (`reminders` or `remindersGlobal` in
`roles.json`), or `Dead`.

Never write a question whose answer is a guess. If the rules leave it open, the right answer is "Storyteller
decides", or leave the question out.

What each level is for (owner, 2026-12-28):

- **Easy** teaches the basics of how one character works: what they learn, what their ability does, what stops it.
- **Hard** is a scenario that takes a bit of thought: two or more characters interacting, drunk or poisoned players,
  or a situation where the Storyteller has to decide. For example: "The Pit-Hag makes a Demon that isn't in play, and
  the old Demon chooses someone. Who do you say died?" Answer: whoever you decide, because deaths that night are
  arbitrary.
- **No night-order questions.** Don't ask who wakes first, or whether a character wakes or kills on the first night:
  the night sheet and the asterisk on the ability already answer that. Ask about the night only when the ability
  itself decides it (the Ravenkeeper wakes only if killed at night; the Zombuul doesn't kill if someone died today).
- Boards in `tb.json`, `bmr.json` and `snv.json` use only that script's characters; the validator checks this.
- Check the board can't change the answer by accident: a Vortox makes Townsfolk information false, a No Dashii
  poisons its Townsfolk neighbours, and a Fang Gu turns the first Outsider it kills into the Fang Gu.

`npm run validate-quiz` (also in `npm run check`) fails when:

- an id, prompt or option is repeated, or `answer` is out of range;
- a character id or reminder token is unknown, a board is the wrong size, or text refers to a seat the board does not
  have;
- a Trouble Brewing, Bad Moon Rising or Sects & Violets board has a seat from another set;
- an `about` character is not on the board, or a board has no Demon and nothing explains why;
- a set has fewer questions than its minimum (tb, bmr and snv 70 with 25 hard; experimental 80 with 15 hard);
- a Trouble Brewing, Bad Moon Rising or Sects & Violets character has no easy question;
- an official jinx has no question;
- the experimental questions cover half or fewer of the experimental characters.

Some questions are generated in `src/rules/quiz/generated.ts` from the official data: one hard question per jinx
(`gen-jinx-*`). They update themselves with the official data.

The player names on the boards are in `src/content/quiz/names.json`: the owner's group, first names only. Add or
change names there; each board takes as many as it needs.

The owner can flag any question in the Quiz tab to hide it or save a corrected answer. The flags can be exported as
`quiz-flags.json`; fold accepted corrections back into the JSON files.

## Read-aloud texts

Bundled texts are in `src/content/readAloud.ts` (`bundledTexts`). They are written for this site; the owner's own
speeches come from the starter data and are never rewritten.

```ts
{ id: 'welcome', category: 'Before the game', title: 'Welcome', text: 'Welcome to Ravenswood Bluff...\n- Keep your eyes closed at night.' }
```

- `id` is stable: the record id becomes `bundled:read:<id>`. Never reuse or change an id; a text the owner deleted is
  not brought back.
- In `text`, a line starting with `# ` is a heading and a line starting with `- ` is a bullet.
- Blanks are filled from the current game: `[dead]`, `[dead list]`, `[alive]`, `[revived]`, `[partner]`, `[winner]`.
  When a blank can't be filled, the reader shows a box to type it. `[Player]` is a removed name from imported text and
  stays as it is.

The owner can also add, edit, hide and favourite texts in the Read aloud tab.

## Death stories

Bundled death stories are in the same file (`bundledDeathStories`), with ids `bundled:death:<id>`.

| `when` | Used when |
|---|---|
| `none` | Nobody died in the night |
| `one` | One player died |
| `many` | More than one died |
| `revived` | Someone came back |

The Dawn card offers the least recently used story of the right kind, favourites first, with blanks filled in.

## Official data

Characters, jinxes, night order and icons come from The Pandemonium Institute's release data and are only changed by
`npm run update-data`. Never edit `src/content/official/` by hand.
