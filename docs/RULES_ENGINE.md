# Rules engine

How to add or fix a character. The engine is in `src/rules/`; see `ARCHITECTURE.md` for how it fits with the rest.

## The two rules

1. **Never invent a ruling.** Behaviour follows the official ability text in `src/content/official/roles.json` first,
   then the wiki's "How to Run" page. Where they differ, follow the official text and add a row to `DECISIONS.md`.
   Where the rules leave a choice open, the step says "Storyteller decides".
2. **Suggest, don't act.** A module returns findings with buttons. Deaths, revivals and the end of the game happen
   only when the owner presses one.

## How a game is worked out

- `GameSetup` (from the Setup tab) + `EngineEvent[]` (the log) → `buildState()` → `GameState`.
- Events are listed in `src/rules/events.ts`: `phase`, `step`, `death`, `survive`, `revive`, `effect`, `effect-end`,
  `character`, `alignment`, `ability-used`, `flag`, `tag`, `nomination`, `execution`, `day-action`, `ghost-vote`,
  `acknowledge`, `game-end`, `game-reopen`, and the step list changes (`step-added`, `step-moved`, `step-reopen`).
- `reduce()` in `src/rules/state/` applies one event. Effects (poison, drunk, protection, madness) carry when they
  end, and end by themselves at the phase they name.
- `buildNightSteps(state)` lists tonight's steps in official order (`src/content/official/nightsheet.json`), one per
  player per character they wake for (their real character, the one they think they are, and gained abilities),
  plus Dusk, Minion and Demon information (7 or more players, first night) and Dawn. Each step is greyed with a reason
  when it doesn't wake anyone: dead, ability used, the module says not tonight, or a kill chosen earlier tonight.
- `guideStep(state, step)` builds the step card: instruction, input, true answer, whether false information is
  allowed and why, and findings.
- `completeStep(state, step, choice)` turns the owner's choice into events.

## A character module

One file per character in `src/rules/characters/<edition>/<id>.ts`, registered in `registry.ts`. Everything is
optional; leave out what the character doesn't need. The types are in `src/rules/characters/types.ts`.

| Part | What it does |
|---|---|
| `night.wakeCheck(context)` | Whether the step wakes anyone tonight, with the reason if not |
| `night.wakesWhenKilled` | For Ravenkeeper-style characters: which kills earlier tonight wake them |
| `night.instruction(context)` | The line on the step card |
| `night.input(context)` | What to ask for: players (how many, self allowed, living only), a character, a number, yes/no |
| `night.trueAnswer(context)` | The correct information, with notes on registration (Spy, Recluse) |
| `night.resolve(context)` | The events the choice causes: effects, flags, tags |
| `night.pendingKills(context)` | Who this step would kill, confirmed at Dawn |
| `night.findings(context)` | Warnings and suggestions with action buttons |
| `night.showCards(context)` | Cards for "Show to player" |
| `night.result(context)` | The short summary shown on the finished step |
| `protection(state, owner, target, cause)` | Whether the owner's ability stops a death (Soldier, Monk, Tea Lady) |
| `ongoingEffects(state, owner)` | Effects that hold while the owner is alive and sober (Tea Lady's neighbours) |
| `reactions(state, owner)` | Prompts after events, such as "the Imp killed itself: pass it on?" |
| `dayAction` | A daytime ability with its input and what it shows (Slayer, Juggler, Artist) |
| `statusNotes(state, owner)` | Lines shown in the player panel |

The `context` gives the state, the step, the acting player (`actor`), the night number and the choice. Helpers in
`characters/helpers.ts` cover common jobs: `effectFrom` builds an effect owned by the step, `infoAnswer` builds a true
answer and says whether false information is allowed because the actor is poisoned, drunk or under the Vortox.

Example: the Monk (`tb/monk.ts`) asks for one player who isn't the Monk and adds a "safe from the Demon" effect
that ends at dawn. `status/protection.ts` reads it when the Demon's kill is checked.

## Characters without a module

Experimental characters, Travellers, Fabled and Loric without a module get the generic module (`generic.ts`): the
official reminder text, input fields that fit the ability's wording, manual tags, and jinx text when both characters
are in play. To give one full help, write a module.

## Adding or fixing a character

1. Read the official ability and reminder text in `roles.json`, then the wiki's "How to Run".
2. Write a test first in `tests/unit/rules/` (`troubleBrewing.test.ts`, `badMoonRising.test.ts`,
   `sectsAndViolets.test.ts`, or a new file). `TestGame` in `fixtures.ts` builds a game from seats and plays it:

   ```ts
   const game = new TestGame('tb', seats).nextPhase().nextPhase().nextPhase(); // night 2
   game.act('monk', ['Eve']).act('imp', ['Eve']);
   expect(dawnSummary(game.state, 2)[0]?.dies).toBe(false);
   ```

3. Write or fix the module, register it in `registry.ts`, and run `npm test`.
4. Record anything you had to decide in `DECISIONS.md`.
5. If the change shows on screen, run the screen tests (`npm run test:e2e`).

## Updating the official data

`npm run update-data` fetches the latest release from The Pandemonium Institute's `botc-release` repository,
validates it and prints what changed (`src/content/official/source.json` records the commit). New characters work
straight away with the generic module. Then run `npm run check`: the quiz validator fails if a new jinx has no
question, which the generated jinx questions usually cover.
