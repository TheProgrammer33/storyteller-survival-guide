# The Storyteller's Survival Guide: full build spec

**Site name: The Storyteller's Survival Guide.** Keep it in one constant (`src/config/site.ts`), used by the page title, app manifest, header, printouts and README. Where space is tight, such as the installed app's icon label, use the short name "Survival Guide". The folder, repository and storage names use the neutral slug `storyteller-site`, so a later name change touches one file.

This file holds every decision made with the owner. It is written for a Claude Code session that will build the whole site without being watched.

---

## 0. Instructions for Claude Code

1. **Build everything in sections 1 to 17.** Do not stop between phases to ask if you should continue.
2. **Do not ask design questions.** If something is unclear, choose the option that best fits section 1, record it in `docs/DECISIONS.md`, and carry on.
3. **Stop only if** you need a login, a password or a payment, or an action would delete the owner's files. Even then, finish all other work first.
4. **Read the owner's rules first.** Other projects in `C:\coderoot` have code rules and documentation rules (look for `CLAUDE.md`, `docs/`, `CONTRIBUTING.md` and similar). Follow them here. Those projects are games, so drop or adapt anything game-specific (engine loops, frame budgets, art pipelines). Write the adapted rules into this project's `CLAUDE.md` and list what you changed. Do not edit the other projects.
5. **Check characters against the source.** For any character behavior, the official ability text in `roles.json` comes first, then that character's "How to Run" section on the wiki. If this spec disagrees with them, they win. Record the difference in `docs/DECISIONS.md`.
6. **Never invent a ruling.** If the sources do not settle a question, the site says "Storyteller decides" and shows the relevant ability text.
7. **Commit at the end of every phase** (section 16) with tests passing.
8. **When done**, write `docs/BUILD_REPORT.md`: what works, what was tested and how, what differs from this spec, and what the owner still has to do.

### Files the owner provides

| File | Put it in | Notes |
|---|---|---|
| `SITE_SPEC.md` (this file) | `docs/` | Safe to commit; it has no player names |
| `night-page-light.png`, `night-page-dark.png` | `docs/design/` | The approved design |
| `starter-data.json` | `private/` | **Never commit.** Sets, speeches and other personal content. No past games |
| Day, night and bell audio | `private/audio/` | **Never commit.** May not be there yet; the site must work without it |

Create `private/` and add it to `.gitignore` in the first commit, before anything else.

---

## 1. Purpose

A private helper for one person who is always the Storyteller for in-person games of Blood on the Clocktower. It sits **beside** the physical grimoire and does not replace it.

It should make these easier, in this order:

1. Knowing what to do next, at night and during the day.
2. Choosing characters for a player count, including bluffs and other setup details.
3. Keeping notes, especially funny or interesting things people say.
4. Looking back at past games.
5. Getting better at the rules through a quiz.
6. Building scripts and printing sheets.

### How the owner plays

- Hosts about once a month, usually 8 to 12 players and sometimes up to 15, and usually two games a night.
- Uses a physical grimoire. In-play tokens go into custom character holders in the center of the table and **each player grabs one**. The site never assigns roles.
- Runs Trouble Brewing, Bad Moon Rising, Sects & Violets and custom scripts, and now owns the experimental characters.
- Days last about 6 minutes, followed by a bell, then nominations.
- Plays crickets, wolves and owls at night through a Bluetooth speaker. The day has no music: the timer and bell do that job (owner, 2026-12-28).

### Principles

- **The Storyteller decides.** The site suggests and explains. It never kills, poisons or ends a game without a click.
- **Warnings never block.** Unusual setups are allowed.
- **Everything can be undone.**
- **Fast at a glance.** The owner is standing, in a dim room, holding tokens.
- **Nothing is mandatory.** A game can be run while recording almost nothing.
- **Works with no internet.**

---

## 2. Scope

**In the first version:** everything in this spec except section 17.

**Not in the first version:** phone sync, accounts, player-facing pages, live AI features, online play.

---

## 3. Platform and tech

The site must run well on a **Chromebook** in Chrome. It is developed on a Windows 11 PC.

| Area | Choice | Why |
|---|---|---|
| Language | TypeScript, `strict` on | Owner's preference |
| UI | React with Vite | Common, quick to build, static output |
| App type | Installable web app (PWA) with offline support | Installs on a Chromebook, needs no server |
| Storage | IndexedDB through Dexie | Large, local, works offline |
| Validation | Zod for every import, backup and data file | Bad files fail with a clear message |
| Routing | Hash-based | GitHub Pages has no server-side routing |
| Styling | CSS modules with CSS variables for themes | No heavy UI library |
| Fonts | Self-hosted through `@fontsource` | Must work offline |
| Tests | Vitest for logic, Playwright for screens | |
| Hosting | GitHub Pages, deployed by GitHub Actions | Free, unlisted link |

Check current versions and documentation when installing. Keep dependencies few.

**Built to go online later:** all reads and writes go through repository interfaces in `src/data/`. No component touches Dexie directly. Every record has a UUID, `createdAt`, `updatedAt` and `deletedAt`, so sync can be added without reshaping the data.

### Screen sizes

- Main target: a Chromebook at 1366×768. Allow for browser bars, so design for a usable area of **1366×650**.
- Must also work at 1280×720 and 1920×1080.
- At 1366×650 on the Night page, the current step and its buttons are visible **without scrolling**, even with 15 players.
- Below 900 px wide, the two book pages stack. It must be usable there but does not need to be polished.

---

## 4. Hosting, privacy and publisher rules

- **Unlisted, not private.** Anyone with the link can open the site. They see an empty app, because game data stays in the owner's browser.
- GitHub Pages on a free account needs a **public repository**, so treat all committed files as public.
- Never commit player names, game history, the owner's speeches or audio. Add a test that fails if anything from `private/` appears in tracked files or in the build output.
- Add `<meta name="robots" content="noindex, nofollow">`. No analytics, no trackers and no third-party requests while the app runs.
- Deployment: create the repository and Pages workflow using the owner's existing `gh` login. If `gh` is not logged in, finish everything else and put exact steps in the build report.

### Publisher policy

The Pandemonium Institute's [Community Created Content Policy](https://bloodontheclocktower.com/pages/community-created-content-policy) applies. Read it before deploying.

- Free forever: no ads, donations or sales.
- Show the official "Community Created Content" logo in Settings and on printed sheets.
- Show this text in Settings and the README: "Unofficial fan-made tool. Not affiliated with or endorsed by The Pandemonium Institute. Blood on the Clocktower is a trademark of Steven Medway and The Pandemonium Institute."
- Never publish it to an app store. Installing it from the browser is fine.
- The policy allows tools for personal use but does not allow distributing tools that compete with the official app or script tool. Do not promote the link. Going properly public is a backlog item that needs the publisher's approval first.

---

## 5. Official game data

Source: the `resources` folder of <https://github.com/ThePandemoniumInstitute/botc-release>, provided for toolmakers.

| File | Holds | Size when checked (December 2026) |
|---|---|---|
| `data/roles.json` | Characters: id, name, team, edition, ability, reminders, setup flag, night reminder text | 181 characters |
| `data/jinxes.json` | Special rules for character pairs | 131 pairs |
| `data/nightsheet.json` | First night and other night order | |
| `characters/**.webp` | Icons, with `_g` (good) and `_e` (evil) versions for most | |
| `community/*.png` | Community Created Content logos | |

Editions: `tb`, `bmr`, `snv`, `carousel` (experimental), `fabled`, `loric`. Teams: `townsfolk`, `outsider`, `minion`, `demon`, `traveller`, `fabled`, `loric`.

- Write `scripts/update-official-data.ts`. It downloads the files, validates them, copies them into the project and prints what changed. Run it once during the build and commit the result with the source commit id.
- The app reads only the local copy.
- Night order always comes from `nightsheet.json`, including its special entries `dusk`, `minioninfo`, `demoninfo` and `dawn`. Never hard-code it.
- Reminder text uses `*TEXT*` for info tokens and `:reminder:` for "place a reminder token". Render both properly.
- Wiki links: `https://wiki.bloodontheclocktower.com/` plus the name with spaces as underscores and special characters encoded. Test that every link resolves and keep an override map for exceptions.

---

## 6. Look and layout

Approved design: `night-page-light.png` and `night-page-dark.png`. The pictures use fallback heading fonts; use the fonts named below. The owner likes this direction but expects to adjust it, so keep colors, fonts and spacing in one token file.

### The book

- The app is an **open book** on a dark desk, with two pages and a double line down the middle.
- **Navigation is a row of wide cloth ribbons hanging over the top of the pages**, each with a notched end. The current ribbon is longer, red and bold.
- Ribbons, in order: **Setup, Night, Day, Notes, Characters, Scripts, Sets, Read aloud, Quiz, Past games**. Settings is a small gear at the bottom corner of the left page.
- On Setup, Night, Day and Notes the **left page is the player circle**. The right page is the work.
- Other tabs use the left page for lists and filters and the right page for detail.

### Colors

| Token | Light | Dark | Use |
|---|---|---|---|
| `desk` | `#2C1F1A` | `#110C09` | Behind the book |
| `page` | `#EFE2C4` | `#231A15` | Book pages |
| `card` | `#F8EFD9` | `#30241D` | Cards, seats, inputs |
| `ink` | `#2B1D14` | `#F0E2C2` | Text, outlines |
| `ink-soft` | `#6A5238` | `#BFA987` | Finished steps, hints |
| `rule` | `#C4AD7F` | `#54412F` | Lines |
| `field-border` | `#8A7048` | `#8A7048` | Input outlines |
| `accent-text` | `#7A1C22` | `#F09A8C` | Character title, evil |
| `accent-fill` | `#7B1D23` | `#8E2A30` | Current ribbon, main danger button |
| `on-accent` | `#FFF3DB` | `#FFF3DC` | Text on `accent-fill` |
| `good` | `#27507A` | `#8FB9E6` | Good players |
| `button` | `#2A1C13` | `#E6CF98` | Main button, tags |
| `on-button` | `#FFF3DB` | `#231A15` | Text on `button` |
| `ribbon` | `#594329` | `#BFA987` | Other ribbons |
| `on-ribbon` | `#FFF3DB` | `#231A15` | Text on `ribbon` |

Text must meet 4.5:1 contrast in both themes. Test it.

### Type

- Titles: IM Fell English. Small headings: IM Fell English SC. Everything else: Alegreya.
- Body text 18 px. Nothing under 14 px.

### Behavior

- Theme setting: Light, Dark, or Follow the game (dark at night, light by day). Default: Light.
- Buttons are at least 44 px tall. Every action works by keyboard.
- Good and evil are never shown by color alone. Evil seats also get a thicker outline and a small mark.
- Respect reduced motion. Motion is limited to short transitions.

### Player circle

- Seats run clockwise in seating order, resizing to fit 5 to 20 seats.
- Each seat shows name, character and tags such as Poisoned, Drunk, Safe or Dead. The Drunk, Lunatic and Marionette show both the real and the believed character.
- Dead seats are dashed, with a mark while the ghost vote is unused.
- **Selecting a seat answers the current question** ("Their choice: click the player they poison"). With no question pending, it opens that player's panel.
- The center shows the phase and how many are alive.

### Cover

Players may walk past the laptop. A **Close the book** button, and the `Esc` key when no dialog is open, instantly hides everything behind a closed book cover showing only the site's name. Clicking or pressing `Esc` again reopens it. Sound and timers keep running, and the timer stays visible on the cover. The cover also appears whenever the app is opened with a game in progress.

---

## 7. Game nights and Setup tab

A **game night** has a date, announcements, a theme, a roster and one or more games. Setup opens on the current night or offers to start one.

### Before people arrive

- The owner's checklist, reset for each night. The template can be edited.
- Announcements for tonight, with "copy from last time".
- Opening theme, chosen from Read aloud. Show when each was last used.

### New game steps

These are sections on one page, not a locked wizard. They can be done in any order and reopened. A game that hasn't started can be removed from the night; the games after it are renumbered.

1. **Character set.** Pick the set this game uses (see Character sets, below). The set brings the script, player count, characters and every detail asked before dealing, such as the Demon's bluffs. Setup shows them with the live counts, warnings and anything the set leaves unanswered, with a link to edit the set. Setup does not change characters itself.
2. **Fill the holders.** The exact tokens to put in the character holders. This is not always the in-play list; see below.
3. **Players and seats.** Type names or pick from earlier players, then drag to reorder. Copy from the night's previous game (game 2 offers game 1, game 3 offers game 2; game 1 has none).
   - The name list is the site's own, not the browser's: alphabetical, filtered as you type, and leaving out anyone already in this game. Each name has a × to take it off the list for players who no longer come.
   - A name already in the game can't be added twice; the owner adds something to tell two players apart.
4. **Who drew what.** Select a seat, then the character that player has. Only unclaimed characters are offered. If a player drew the token standing in for the Drunk, Marionette or Lunatic, the site records both. Choosing a different set in step 1 clears every draw; editing the set clears only the draws that no longer fit.
5. **After seating.** Questions that need real players, such as the Fortune Teller's red herring.

### Player count table

| Players | Townsfolk | Outsiders | Minions | Demon |
|---|---|---|---|---|
| 5 | 3 | 0 | 1 | 1 |
| 6 | 3 | 1 | 1 | 1 |
| 7 | 5 | 0 | 1 | 1 |
| 8 | 5 | 1 | 1 | 1 |
| 9 | 5 | 2 | 1 | 1 |
| 10 | 7 | 0 | 2 | 1 |
| 11 | 7 | 1 | 2 | 1 |
| 12 | 7 | 2 | 2 | 1 |
| 13 | 9 | 0 | 3 | 1 |
| 14 | 9 | 1 | 3 | 1 |
| 15 | 9 | 2 | 3 | 1 |

Travellers are extra and are not counted here. With 5 or 6 players, the Demon and Minions do not get their usual first-night information.

### Characters that change setup

Handle every character whose ability has square brackets. As of December 2026:

| Character | Change |
|---|---|
| Baron | +2 Outsiders |
| Godfather | -1 or +1 Outsider |
| Fang Gu | +1 Outsider |
| Vigormortis | -1 Outsider |
| Balloonist | +0 or +1 Outsider |
| Hermit | -0 or -1 Outsider |
| Xaan | X Outsiders; ask for X |
| Kazali | Any number of Outsiders; the Demon chooses the Minions |
| Lord of Typhon | +1 Minion, evil sits in a line with the Demon in the middle, any number of Outsiders |
| Lil' Monsta | +1 Minion |
| Village Idiot | +0 to +2 extra copies; one extra is drunk |
| Huntsman | Adds the Damsel |
| Choirboy | Adds the King |
| Bounty Hunter | 1 Townsfolk is evil |
| Marionette | Must sit next to the Demon; check after seating |
| Summoner | No Demon at the start |
| Atheist | No evil characters |
| Legion | Most players are Legion |

Treat changes as allowed ranges that add together. Townsfolk make up the difference.

### Details to ask for

| If in play | Ask before dealing | Ask after seating |
|---|---|---|
| Any Demon, 7+ players | 3 bluffs: good characters not in play | |
| Drunk | Which Townsfolk they think they are (not in play) | |
| Marionette | Which good character they think they are | Warn if not beside the Demon |
| Lunatic | Which Demon they think they are, and 3 fake bluffs | Which players are shown as their Minions |
| Fortune Teller | | Red herring: a good player |
| Washerwoman, Librarian, Investigator | Which character is shown | Which 2 players (Librarian may learn zero) |
| Grandmother | | The grandchild |
| Evil Twin | | The opposing twin |
| Village Idiot | How many | Which extra is drunk |
| Bounty Hunter | | The evil Townsfolk, and the evil player shown |
| Snitch | 3 bluffs for each Minion | |
| Boffin, Alchemist, Pixie, Amnesiac and other setup choices | The ability or character involved | As needed |
| Cerenovus, Harpy and other madness characters | | Nothing; tracked nightly |

Bluff picks default to characters not in play and not the Drunk's believed character, and mark which are easy to claim. They stay suggestions.

### What goes in the holders

- **Drunk:** the believed Townsfolk's token goes in. The Drunk token stays out.
- **Marionette:** the believed good character's token goes in. The Marionette token stays out.
- **Lunatic:** a Demon token goes in. If it is the same Demon as the real one, tell the owner that a second token is needed.
- **Lil' Monsta:** not in the holders.
- **Summoner:** no Demon token.
- Confirm each against the wiki, along with any other character that is not simply drawn. The `bag-disabled` flags in `roles.json` are a useful cross-check.

### Character sets

Sets have their own **Sets** tab: a list on the left, the open set on the right. A set has a title, script, player count, characters, the numbers some characters need (extra Village Idiots, the Xaan's X, Legion), every detail asked before dealing (bluffs, the Drunk's Townsfolk and so on), notes, an "idea" flag and a played count. The owner's existing sets arrive in `starter-data.json`.

- The list filters by script and player count, and "never played". Add, edit, duplicate and delete from it.
- Choosing characters uses a grid grouped by type, with icon, name and ability on hover or focus. Click to add or remove.
  - A live count compares the picks with the target, for example "Townsfolk 4 of 5".
  - The target changes with setup abilities, for example the Baron adds 2 Outsiders.
  - Show warnings for wrong counts, jinxes, missing required partners, and characters used in recent games.
  - Search, filter, and a "random for this type" button that fills only the empty slots the owner asks for.
- The details asked before dealing come from the table above. Details asked after seating stay in Setup.
- The open set has a **Save and close** button that returns to the list.
- Changes save at once and pass on to any game still in setup that uses the set. A game that has started keeps what it began with.
- A set's played count goes up when a game that uses it starts.

---

## 8. Night tab

The left page is the player circle. The right page is tonight's list.

### The list

- Built from the night order for the characters in play, including drunk and poisoned players who still wake, plus Minion and Demon information, dawn, and any Storyteller tasks.
- Finished steps are soft text with a tick and a short result, such as "Fay and Ivy".
- **The current step opens in place** as a large card. Later steps show one line of preview.
- Any step can be opened, skipped, redone or moved, and extra steps can be added.
- A step that no longer applies, such as a character who died, is greyed out with the reason.

A switch at the top changes to **one at a time**: only the current step in large type, with Back and Next. Remember the choice.

### A step card

1. Character name, player, and "Wake Jon" or "Do not wake".
2. What to do: the **official reminder text** for this night, with info tokens and reminder marks shown properly. Under it, a line from the site only when tonight's situation needs one (for example, the Po charged up).
3. State that matters now: poisoned, drunk, protected, already used.
4. What the site worked out, with reasons: "Last night's target, Dot, dies now. The Innkeeper and Tea Lady don't protect her."
5. Input: select players in the circle, choose a character, or enter a number or yes/no. Each input says whose choice it records: "Their choice: click the player they point to" when the owner records what the player chose, "Your choice:" when the owner decides.
6. For information characters: the **true answer**, and an **"I showed false information"** tick. The input in step 5 records what was shown (the number, yes or no, or the characters); the tick fills itself in when the site can compare that with the truth, and the owner can change it. The Mathematician counts these ticks. If the player is drunk or poisoned, or a Vortox is in play, say that false information is allowed or required. The Dreamer's input has a good and an evil character to show. *(Owner decision 2026-12-29: replaces the free-text "What you showed" box.)*
7. Buttons, with Done as the main one.

### Show to player

Full-screen cards the owner can turn the laptop around to show: "These are your Minions", "These characters are not in play" with 3 bluffs, "You are", "This player is", "This player is one of these" (the Dreamer's two characters), "This character selected you", a number, yes or no, and free text. They cover everything else on screen. This is optional, since the owner has physical tokens.

### Dawn

1. A summary of who died, with the reasons.
2. The owner confirms or changes the deaths.
3. A death story from Read aloud is offered with the names filled in. "Another one" picks a different story.
4. **Start the day** stops the night sounds, clears effects that end at dawn, and opens Day.

### Always visible

Night sound on/off and volume, Jot it down (section 10), Undo, and Close the book.

---

## 9. Day tab

### Timer

- Defaults to 6:00; the default can be changed in Settings.
- Buttons: Start/Pause, +1 minute, +2 minutes, Ring bell now.
- No day music: the timer is the day's clock. At zero the bell rings.
- After the bell, go to nominations.
- Base the timer on clock time so that a sleeping tab does not slow it. Keep the screen awake with the Wake Lock API while a timer runs.

### Nominations

- Select the nominator, then the nominee.
- Warn if either has already nominated or been nominated today, or if a dead player nominates.
- Tap seats for votes in clockwise order, or type a total. Ghost votes are used up and shown.
- Votes needed: at least half of the living players, rounded up. Show who is **about to die**. A tie means nobody.
- Special cases to prompt for: Virgin, Witch, Butler, the owner's New Butler, and Traveller exile (needs half of all players, dead players may vote freely, and it is not an execution).
- Ending the day confirms the execution and shows its effects: Saint, Fool, Devil's Advocate, Pacifist, Tea Lady, Minstrel, Undertaker, Mastermind, Vortox, Mayor and so on.

### Day abilities

Quick actions for characters in play: Slayer shot, Gossip statement, Juggler guesses, Savant's two statements (two boxes, each with a "True" tick; any mix of ticks is allowed, with a note when it isn't one of each), Artist question, Moonchild and Klutz choices, madness checks.

### Gossip log

- Explain on the page what it is for. Record a statement for any player, whether or not they are really the Gossip, because players bluff it. Entry must take seconds: choose who said it, type, Enter.
- Selecting a seat in the circle always opens the player's panel (or answers the nomination question); the Gossip log has its own "Who said it" list.
- The real Gossip's statement appears at night, marked True or False by the owner.
- Statements are grouped by day and kept with the game.

### Penalties

The Hell's Librarian punishments from the starter data appear as a list, with a line explaining the Fabled. Choosing one records it on the player and adds a reminder until it ends.

### Nightfall

Shows what changed today, clears effects that end at dusk, starts the night sounds and opens Night.

---

## 10. Notes tab and Jot it down

- **Jot it down** is on Night and Day at all times, and the shortcut `N` focuses it from anywhere. Type, press Enter, done. It saves the time, phase and game by itself.
- Optional tags: one or more players, and a type: **Moment** (default), Claim, Gossip, Ruling, Reminder, Other.
- Reminders can be set to appear at "tonight", "next dawn", "next nominations", or "when this player dies".
- The Notes tab shows the player circle on the left. The right shows either all notes in time order or the selected player: character, claims, status history, night choices, information received and notes.
- Everything can be searched and edited. Deleting can be undone.

---

## 11. Smart help

### Level of help

| Characters | Help |
|---|---|
| Trouble Brewing, Bad Moon Rising, Sects & Violets | Full: tracks effects, works out results, explains why |
| Experimental characters, Travellers, Fabled, Loric | Official reminder text, input fields that fit the ability, tags the owner sets by hand, and jinx text when both characters are in play |
| House characters | Custom ability text plus manual tags |

### How it works

- Game state is built from an ordered list of events (choices, deaths, effects, corrections). Undo removes the last event. Editing an old event replays the rest and warns about anything that changed.
- An effect has a type, target, source character and an end: dusk, dawn, a count of days, the source's death, or never. If the source becomes drunk, poisoned or dead, its effects pause or end as the rules require.
- Each full-help character is one module in `src/rules/characters/`: when it wakes, what it asks for, its true answer, its effects and its explanation. A generic module covers everything else.
- Every result returns **text reasons**, not only an answer.
- Where the rules give the Storyteller a choice, offer the choice. Never pick silently.

### Rules the engine must get right

Write a test for each. Confirm each against the official ability text and wiki first.

**General**

- Drunk or poisoned players still wake and get information, which may be false.
- "Can't die", "safe from the Demon" and "executed but doesn't die" are three different protections.
- Neighbor abilities say whether they mean living neighbors. Skip dead players only then.
- Recluse and Spy may register differently. Wherever that matters, give the owner the choice.
- Evil wins when two players are left alive with a living Demon. Good wins when the Demon is dead. Both are prompts, and abilities can change them.

**Trouble Brewing**

- Monk and Soldier stop the Demon's ability, not other causes of death.
- An Imp that kills itself passes to a living Minion.
- Scarlet Woman becomes the Demon if 5 or more players were alive when the Demon died.
- Mayor: the owner may redirect a night death; wins with 3 alive and no execution.
- Virgin works on the first nomination only, and only a Townsfolk nominator is executed.
- Saint executed means their team loses.
- Undertaker, Ravenkeeper, Empath, Chef and Fortune Teller show the true answer and note when it may differ.

**Bad Moon Rising**

- Pukka: tonight's target is poisoned, and last night's target dies and becomes healthy. If the Exorcist stops the Pukka from waking, the earlier target still dies.
- Tea Lady: while both her living neighbors are good, they can't die. **Recheck after every death**, since her neighbors change. The owner asked for this reminder specifically.
- Innkeeper: 2 players can't die tonight, and 1 of them is drunk until dusk.
- Sailor can't die while sober, and either they or their target is drunk.
- Goon: the first player to choose them each night becomes drunk, and the Goon takes that player's alignment. They wake only when their alignment changes.
- Fool survives their first death.
- Devil's Advocate, Exorcist: warn on the same choice two nights in a row.
- Gossip: a true statement kills one player of the Storyteller's choice.
- Grandmother dies if the Demon kills the grandchild.
- Moonchild: a good target dies that night.
- Godfather kills at night if an Outsider died that day.
- Assassin's kill ignores protection.
- Minstrel: a Minion's death by execution makes everyone else drunk until dusk the next day.
- Courtier: 3 nights and 3 days.
- Zombuul acts only if nobody died that day, and its first death is only apparent.
- Po: choosing nobody gives 3 choices next night.
- Shabaloth: 2 deaths, and a player chosen last night may come back.
- Mastermind: one extra day after the Demon is executed.
- Lunatic: record their choices and show them to the Demon.
- Chambermaid: count players who woke because of their own ability.

**Sects & Violets**

- No Dashii poisons the nearest Townsfolk on each side.
- Vigormortis: Minions it kills keep their ability and poison a Townsfolk neighbor.
- Fang Gu: the first Outsider it kills becomes an evil Fang Gu, and the old one dies. The new Fang Gu is woken to learn it and does not choose until the next night.
- A player who becomes the Demon during the night (the Imp's star-pass, the Fang Gu's jump) does not choose that night. If a second Demon chooses on the same night, warn and say why it may be right (a Pit-Hag).
- Vortox: Townsfolk information must be false, and evil wins on a day with no execution.
- Snake Charmer choosing the Demon swaps character and alignment and poisons the new Snake Charmer.
- Philosopher makes the in-play copy of the chosen character drunk.
- Pit-Hag changes a character. If a Demon is created, deaths that night are up to the Storyteller.
- Barber, Sweetheart, Klutz, Sage, Juggler, Flowergirl, Town Crier and Oracle react to the events they depend on.
- Evil Twin: good can't win while both live, and evil wins if the good twin is executed.
- Witch: the cursed player dies if they nominate. The ability is lost at 3 alive.
- Cerenovus and Mutant: a madness reminder during the day.
- Mathematician: suggest a number with its reasons; the owner enters the final one.

### Worked example (use as an end-to-end test)

Bad Moon Rising, 9 seats in order: Ash Moonchild, Bea Innkeeper, Cal Devil's Advocate, Dot Grandmother, Eli Exorcist, Fay Gossip, Gus Goon, Ivy Tea Lady, Jon Pukka.
Night 1: Jon chooses Dot.
Night 2: Bea protects Fay and Ivy, and Ivy is drunk. Cal chooses Cal. Eli chooses Ash.
On the Pukka step the site must say that Dot dies now, that the Innkeeper did not protect Dot, and that the Tea Lady protects nobody, because one of Ivy's neighbors (Jon) is evil and Ivy is drunk.

---

## 12. Characters and Scripts tabs

### Characters

- All official characters with icon, type, edition, ability, night reminders, setup effects, jinxes and wiki link.
- Search by name or ability words. Filter by type, edition, "wakes first night", "wakes other nights", "changes setup" and "owned tokens".
- Characters are listed A to Z by default, with a "By type" option. *(Owner, 2026-12-29)*
- The owner's notes on each character, times used, and last used.
- A "want to try" list, seeded from the starter data.
- **House characters:** copy an official character and change its ability text, clearly marked as a house rule. The starter data has two Butler versions.

### Scripts

- Library: the three main scripts, the owner's scripts, and imports.
- A script's characters are listed A to Z within each type, and so is the builder. *(Owner, 2026-12-29)*
- Builder: pick characters by type with the same search and filters. Show counts by type, jinxes, and the first and other night order.
- Warnings, never blocking: too few of a type for the chosen player range, no Demon, missing partners such as Huntsman without Damsel, no source of false information, no information characters, and jinxes.
- Standard shape for a full script: 13 Townsfolk, 4 Outsiders, 4 Minions, 4 Demons. Show it as guidance.
- **Import and export the official script tool's JSON**, including `_meta` and custom characters. Test that a file survives import then export unchanged in meaning.
- **Printable player sheet**, Letter and A4: icons, abilities, jinxes, house-rule text, script name, and the Community Created Content logo. Player counts and night order are options. Clean black and white printing must work.

---

## 13. Read aloud and Quiz tabs

### Read aloud

- The owner's speeches, themes, nomination script and teaching guides, grouped by category and shown in large type for reading while standing.
- A session can queue what to read tonight.
- Blanks such as `[dead]`, `[alive]`, `[dead list]`, `[revived]` and `[partner]` are filled from the game, or asked for.
- Death stories are matched to the night: nobody died, one died, several died, or someone came back. Prefer ones not used recently and show when each was last used.
- Everything can be edited, added, hidden, favorited and deleted (with a confirm step).
- Ship a small set of **original** generic texts so that the app is useful before import. The owner's own texts come only through import. The empty page explains what the tab is for and which texts are examples.

### Quiz

Purpose: help the owner find and remember odd rules and interactions. *(Owner decision 2026-12-25: every question is
asked on a grimoire, like the official quiz.)*

- Choose a script, or "whatever I'm running next", or specific characters. Choose 10, 20 or endless.
- **Choose a level:** **Easy** teaches what each character does, one scenario at a time. **Hard** asks about tricky
  situations: interactions, jinxes, drunk or poisoned players and edge cases. Or both, mixed.
- **Every question is a scenario on a grimoire.** The left page shows a board of 5 to 15 seats with each player's
  name, character icon, reminder tokens, and whether they are dead or have used their ghost vote. No question simply
  asks "what does this character do?".
- **Character text, like on the tokens:** under the question, list every character on the board with its ability.
  Resting the pointer on a seat shows that character's ability too.
- **A question is used only if every character it needs is on the chosen script,** and the whole board comes from the
  chosen characters too. Background seats from another set are swapped for harmless characters on the script, or the
  question is left out if a swap could change the answer (owner, 2026-12-28).
- **Specific characters** works differently: any question about at least one picked character is used, on its original
  board (owner, 2026-12-28).
- Multiple choice with 2 to 4 options. After answering, show the correct answer, the seats the question is about
  highlighted on the board, a plain explanation and a source link.
- **Player names** on the boards come from `src/content/quiz/names.json`: the owner's group, first names only (owner
  decision 2026-12-25). The names are spread around each board the same way every time a question is shown.
- **Repeat what I miss:** a simple spaced repetition schedule brings missed questions back sooner.
- Show weak characters and progress for each script.
- **Flag a question:** hide it, or save the owner's own corrected answer and note. List flagged questions, with export.

### Question bank

Stored as JSON files in `src/content/quiz/`, written during the build. Each file has an `easy` and a `hard` list.

| Set | Minimum | Hard at least |
|---|---|---|
| Trouble Brewing | 70, with an easy question for every character | 25 |
| Bad Moon Rising | 70, with an easy question for every character | 25 |
| Sects & Violets | 70, with an easy question for every character | 25 |
| Experimental characters | 80, covering most characters | 15 |
| Built automatically from data (jinxes) | One hard question for each of the 131 jinxes | |

Each question has: `id`, `about` (the characters it needs), `board` (the seats), `q` (the question), `options`,
`answer`, `show` (the seats to highlight), `why` (the explanation), and optionally `sources` (URLs; the wiki pages of
the `about` characters by default) and `stated` (true when the source says it outright; otherwise `derived`).

Rules for writing them:

- Read the wiki page for each character first. Write questions and explanations in your own words; do not copy passages.
- No question without a source. If the sources leave it open, either skip it or make "The Storyteller decides" the right answer.
- Wrong options must be believable and clearly wrong.
- Boards for Trouble Brewing, Bad Moon Rising and Sects & Violets use only that script's characters. Check that nothing
  else on the board changes the answer, such as a Vortox making Townsfolk information false.
- **Easy** teaches how one character works; **hard** is a scenario that takes some thought. No questions on night order or on whether a character wakes or kills the first night, which the night sheet already answers (owner, 2026-12-28).
- Every reminder token on a board must be one of that character's official reminders. Every board needs a Demon unless
  a character on it explains why not (the Atheist, the Summoner, Lil' Monsta).
- Write a validator that checks ids, sources, boards, seat references, levels and coverage. Then do a second pass that
  rereads every question against its source, and record how many were fixed or dropped in the build report.
- If the wiki can't be reached, use the official ability text and jinxes, mark questions `derived`, and say so in the build report.

---|---|
| Trouble Brewing | 70 |
| Bad Moon Rising | 70 |
| Sects & Violets | 70 |
| Experimental characters | 80, with at least one for most characters |
| Built automatically from data (jinxes, night order, setup changes) | One template per type, covering all 131 jinxes |

At least half of the written questions must involve two or more characters, and at least a third must be scenarios.

Each question has: `id`, `characters`, `type`, `prompt`, `options`, `correct`, `explanation`, `sources` (URLs), and `basis`: `stated` (the source says it) or `derived` (follows directly from quoted rules).

Rules for writing them:

- Read the wiki page for each character first. Write questions and explanations in your own words; do not copy passages.
- No question without a source. If the sources leave it open, either skip it or make "The Storyteller decides" the right answer.
- Wrong options must be believable and clearly wrong.
- Write a validator that checks ids, sources, exactly one correct option and no duplicates. Then do a second pass that rereads every question against its source, and record how many were fixed or dropped in the build report.
- If the wiki can't be reached, use the official ability text and jinxes, mark questions `derived`, and say so in the build report.

---

## 14. Past games tab

- **Game nights** by date, each with its announcements, theme and games.
- **Full replay** of a game: setup, seating, each night and day in order, notes in place, and the result. Step through it with the player circle updating.
- **Player stats:** games, times good and evil, characters played, wins by team, survival, and nominations made.
- **Character stats:** times used, last used, win rate, never used, and most overused in the last 6 games.
- **Script stats:** games, good and evil wins, and average length.
- **Moments:** all quotes and funny notes in one place, with search, favorites, players, and a "random moment" button.
- Show the number of games behind every percentage. Do not show a win rate for fewer than 3 games.
- Ending a game asks for the winner, how it ended, and an optional reflection: what went well, what to change.
- Games recorded in the site can be fixed by hand afterwards.

Past games are **not imported**. History, replays and all stats begin with the first game recorded in the site. Say this in the empty state.

---

## 15. Data, backup, import and sound

### Main records

`GameNight`, `Game`, `GameEvent`, `Player`, `Seat`, `Note`, `Script`, `CharacterSet`, `HouseCharacter`, `CharacterNote`, `ReadAloudText`, `DeathStory`, `Checklist`, `QuizProgress`, `QuizFlag`, `AudioTrack`, `Setting`. Define each with Zod and document them in `docs/DATA_MODEL.md`. Include schema version numbers and migrations from the start.

### Saving

- Save every change right away. There is no Save button for games. Closing the tab in the middle of a night must lose nothing.
- Ask the browser for persistent storage on first use.

### Backup

- **Automatic:** the owner picks a folder once (File System Access API, supported in Chrome on ChromeOS and Windows). Write a dated backup at the end of each game and once on each day of use. Keep the newest 30. If the browser asks for folder permission again, show a gentle prompt and never fail silently.
- **Manual:** "Download everything" and "Restore from file". Restoring first saves a backup of what is there now, then offers to merge or replace.
- Settings shows the last backup time. Remind the owner if there has been none for 30 days and data has changed.
- Moving to another computer is download there, restore here. Audio files are an optional part of a manual backup.

### Starter data import

`starter-data.json` has `format: "storyteller-site-starter"` and `version: 1`. It is loaded through **Settings, Import**, never bundled into the site.

| Key | Goes to |
|---|---|
| `gameNights` | Not imported. The key is kept and left empty on purpose; any games in it are skipped and the preview says so |
| `setups`, `setupIdeas` | Character sets |
| `scripts`, `houseCharacters` | Scripts tab, house characters |
| `readAloud`, `deathStories` | Read aloud |
| `checklists` | Setup, Night and Day checklists |
| `punishments`, `zenomancer` | Penalties, and the Zenomancer goal picker |
| `standingReminders` | Character reminders shown during play |
| `wantedCharacters` | "Want to try" list |

- Show a preview with counts before importing. Importing twice must not create duplicates.
- Items with `needsReview` show a small "check this" note with the reason.
- `[Player]` in imported text is a removed name. Leave it as it is.
- Past games are never imported. History starts with the first game recorded in the site.
- Imported speeches are the owner's words. Do not rewrite them. One line is looser than the official rules: "It is not possible for two people to be the same character." Show a small note beside it that a few characters, such as the Village Idiot and Legion, are exceptions.

### Sound

- Two slots: night and bell (the day has no music). The owner loads files in Settings, and they are kept in the browser's storage. They are never uploaded or committed.
- No sounds are bundled. Until the owner adds a file, that slot stays silent. *(Owner, 2026-12-29)*
- Loop with a short crossfade so the join can't be heard. Separate volumes, fade in and fade out, and a test button for each.
- Browsers block sound until the first click. If sound is blocked, show a clear "Turn on sound" button.

---

## 16. Build phases and definition of done

| Phase | Build | Done when |
|---|---|---|
| 1. Foundation | Repo, rules, `private/` protection, tooling, book layout, themes, ribbons, storage, backup, official data | App installs, works offline, both themes match the pictures |
| 2. Setup | Game nights, checklists, character sets with their picker and details, holders, seating | Every set in the starter data loads and shows the right counts |
| 3. Rules engine | Events, effects, generic module, all characters in the three main scripts | All section 11 tests pass |
| 4. Night and Day | Both tabs, show-to-player cards, timer, sound, nominations, gossip, dawn and dusk | The worked example passes from setup to dawn |
| 5. Notes and history | Notes, reminders, end of game, replay, stats, moments, starter import | Import works twice without duplicates and adds no games |
| 6. Characters and scripts | Library, builder, import/export, house characters, printing | Official JSON round trip passes |
| 7. Read aloud and quiz | Texts, death stories, question bank, spaced repetition, flags | Bank meets the minimums and passes the validator |
| 8. Finish | Accessibility, screen sizes, performance, docs, deploy | Everything below is true |

### Definition of done

- [ ] Type check, lint, unit tests and Playwright tests pass from a clean clone.
- [ ] Playwright plays three full games: Trouble Brewing with 8, Bad Moon Rising with 12, Sects & Violets with 10, plus setup only for 5 and 15.
- [ ] A reload in the middle of a night step loses nothing.
- [ ] A test with the network off passes for every tab.
- [ ] At 1366×650, 1280×720 and 1920×1080, screenshots of every tab in both themes have been looked at and fixed.
- [ ] Every action can be done by keyboard, and contrast passes.
- [ ] A first load takes under 3 seconds on a mid-range Chromebook profile. Clicks respond in under 100 ms.
- [ ] No console errors.
- [ ] Nothing from `private/` is in git history or the build output.
- [ ] The site is live on GitHub Pages, or the exact remaining steps are in the build report.

### Documentation to write

| File | For |
|---|---|
| `README.md` | What it is, how to run, test and deploy |
| `CLAUDE.md` | Project rules adapted from `C:\coderoot` |
| `docs/USER_GUIDE.md` | The owner: a full game night step by step, Chromebook install, sounds, backup and restore. Also available in the app under Settings, Help |
| `docs/ARCHITECTURE.md` | How the parts fit together |
| `docs/DATA_MODEL.md` | Records, versions, migrations |
| `docs/RULES_ENGINE.md` | How to add or fix a character |
| `docs/CONTENT_GUIDE.md` | How to add quiz questions, texts and stories |
| `docs/DECISIONS.md` | Every choice made without the owner |
| `docs/CREDITS.md` | Data, icons, fonts and sound sources |
| `docs/BACKLOG.md` | Section 17 |
| `docs/BUILD_REPORT.md` | Final report |

### Keyboard shortcuts

| Key | Action |
|---|---|
| `1` to `9`, then `0` | Switch ribbon |
| `N` | Jot it down |
| `Enter` | Finish the current step |
| `Backspace` | Previous step |
| `Space` | Pause or resume the timer or sound |
| `Ctrl+Z` | Undo |
| `Esc` | Close or open the book |

Shortcuts are off while typing. Show the list with `?`.

---

## 17. Backlog (do not build)

1. Phone companion for the Storyteller: synced note-taking with fewer features.
2. Players take their own notes, which the Storyteller can read but other players can't.
3. Live sync between devices, using an online database behind the interfaces in `src/data/`.
4. Private hosting with an email login.
5. Going properly public, after approval from The Pandemonium Institute.
6. Full smart help for experimental characters, starting with the "want to try" list.
7. AI-written quiz questions.
8. Discord links, such as the game date poll.

---

## 18. Decision log

| Topic | Decision |
|---|---|
| Users | The owner only at first; maybe public later |
| Role | Always the Storyteller |
| Grimoire | Helper beside the physical one |
| Picking characters | The owner picks by eye; the site handles the details |
| Character sets | Their own tab; Setup only picks a set, and the set holds the bluffs and other details (owner, 2026-12-26) |
| Dealing | Players grab holders; the site only records it |
| Night view | Checklist and one at a time, with a switch |
| Sound | Own audio files, not YouTube; night music and the bell only (owner, 2026-12-28) |
| Look | Parchment book, hanging ribbon tabs, player circle, checklist that opens in place, plus dark mode |
| Smart help | Three main scripts in full; the rest get reminders and manual tags |
| Quiz | Prebuilt bank, explained answers, scenarios, spaced repetition, flags |
| Scripts | Import/export, browse by type, warnings, printable sheets |
| History | Replays, player stats, character stats, moments. Starts with the first game recorded in the site; past games are not imported |
| Imported names | Removed |
| Device | Chromebook laptop first; phone later |
| Hosting | Unlisted GitHub Pages link |
| Language | TypeScript |
| Code rules | Same as the other `C:\coderoot` projects, adapted for a website |
| Name | The Storyteller's Survival Guide, kept in one constant |
