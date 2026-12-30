# Decisions

Choices made during the build, and where they differ from the spec or the official sources. Newest at the bottom of
each section.

## Owner decisions

| Date | Decision | Effect |
|---|---|---|
| 2026-12-25 | Commits, pushes and deploys happen only with the owner's approval. | Overrides the spec's "commit after each phase". The work is reviewed and committed at the end. |
| 2026-12-25 | **Past games are not imported.** `gameNights` in `starter-data.json` is empty on purpose. | History, replays and stats start with the first game recorded in the site. The importer skips anything in `gameNights` and the preview says how many games it skipped. The spec (sections 0, 14, 15, 16, 17 and 18) and the unit tests were updated to match. Removed: the past-game mapping in `src/data/starterImport.ts` and the `importedLog` field on games. |
| 2026-12-25 | **The quiz asks every question on a grimoire,** like the official quiz. No "what does this character do" questions: every question is a scenario. **Easy** teaches each character's basics; **Hard** is tricky situations. | All quiz questions were rewritten with boards (spec section 13). The rule that half the questions involve two characters and a third are scenarios was replaced by easy and hard minimums and an easy question for every base-script character. |
| 2026-12-26 | **Character sets get their own Sets tab,** with a list to add, edit, duplicate and delete from. **Setup only picks a set,** and the set holds the bluffs and the other details asked before dealing. | Spec section 7 rewritten: Setup has five steps (Character set, Fill the holders, Players and seats, Who drew what, After seating). The character picker, counts and "before dealing" questions moved to the set. Spec sections 6 and 16 list the new ribbon and shortcut. |
| 2026-12-26 | **Setup can remove a game,** the player name box uses the site's own list (alphabetical, without anyone already seated, and names can be taken off it), **Copy seats** offers only the previous game, and the set editor has **Save and close**. | Spec section 7 updated. Two players with the same name are told apart by the owner, for example "Sam B". |
| 2026-12-28 | **No Undo remove for games. Choosing another set clears who drew what. Night steps lead with the official reminder text. The Day page drops group talk, day music and the seat-mode switch,** and explains the Gossip log and Penalties. **A Demon that passes to a new player at night does not choose again that night.** | Spec sections 4, 7, 8, 9, 11 and 15 updated. The day timer and bell stay. |
| 2026-12-28 | **Quiz: easy teaches how a character works, hard is a scenario that takes thought, and there are no night-order questions.** Read-aloud texts can be deleted. | Applied the owner's three flags. Removed the 21 generated night-order questions and 8 written "does it wake or kill the first night" questions; added 8 hard scenarios. Rules written into CONTENT_GUIDE.md and spec section 13. |
| 2026-12-28 | **A quiz shows only seats from the chosen characters.** The flagged Seamstress question no longer has a Vortox on its board. | Background seats from another set are swapped at quiz time, or the question is skipped. Five Sects & Violets easy questions had an unmentioned Vortox; it became the Fang Gu. |
| 2026-12-28 | **A quiz on specific characters uses every question about any picked character, on its original board.** | Picking four characters left no questions to start with, because a script quiz needs every character a question is about, and every seat, to be on the list. Script quizzes keep that rule. |
| 2026-12-29 | **Savant statements get a box each with a "True" tick; the Dreamer records a good and an evil character shown; the "What you showed" box is gone.** | The owner asked. The step's own input (number, yes/no, characters) already records what was shown and makes the Show card, so the free-text box was the duplicate. It became an "I showed false information" tick, which the Mathematician counts instead of comparing text. Old logs keep their text and are still counted. Step events gained optional `falseInfo`, `characterIds` and `statements` fields; old events still read, so no schema version change. |
| 2026-12-25 | **The owner's group's first names may be committed** in `src/content/quiz/names.json`, for the quiz boards. | They are first names only, as the official quiz uses its staff's names. Everything else with player names stays in `private/` (CLAUDE.md rule 3). The owner sent 15 names, enough for the largest 15-seat board. |

## Rules

| Topic | Decision |
|---|---|
| Easy-to-claim bluffs | A bluff is marked easy to claim when the character has no first-night reminder, so no first-night information has to be invented. This is a heuristic; the bluffs stay suggestions. |
| Kills earlier in the night | A Demon's kill is only confirmed at Dawn (the owner marks the death), but night order decides who is alive for later steps. So a player chosen earlier tonight, whose death isn't stopped, is greyed for their later steps with the reason, and the Ravenkeeper (any kill) and Sage (Demon kill) wake for one. The owner can still decide otherwise at Dawn. Found by the screen tests: the Undertaker killed by the Imp was being woken. |
| Deaths confirmed at Dawn | The death records which character caused it, so the player's story says "Killed by the Imp" rather than "Marked dead tonight". |
| Zenomancer goals | The goal picker appears in Setup, "After seating", when the Zenomancer is in play. A goal given to a player is saved as a reminder note on that seat, so it shows in Notes and in their story. The site never decides whether a goal was achieved or what true information to give. |
| Reminder timing | "Tonight" shows during any night until marked done. "Next dawn" shows on the Dawn card, and on the day page once a day has started since the note was made. "Next nominations" shows on the day page. "When this player dies" shows once any tagged player is dead. Each stays until marked done. |
| Atheist | With the Atheist in play the setup counts expect no Minions and no Demon, and the "No Demon" warning is not shown. |

## Setup, scripts and content

| Topic | Decision |
|---|---|
| Script checks | "No source of false information" looks for a character whose ability mentions drunk, poison, false, register, mad or wrong; "no information characters" looks for "learn", "you start knowing" or "you know". These are text heuristics, so the warnings say "check" rather than "wrong". |
| Script size check | A script is checked for the largest chosen player count plus 3 Townsfolk bluffs and room for a +2 Outsider modifier. |
| Bundled texts | The site ships its own short read-aloud texts and death stories, written for it, so Read aloud is useful before any import. They have stable ids and a deleted one is never brought back. |
| Character grids | Character, script and picker grids pack their rows at the top (`align-content: start`), so cards stay the same distance apart when a page holds fewer than fill it. Reported by the owner. |
| Character picker ticks | Reported by the owner: on chosen cards the bold name and the tick overflowed the card. Chosen cards now keep normal weight and show the tick as a badge on the icon's corner, taking no room from the name. Columns are at least 165px so every official name fits without breaking a word; a screen test measures every name. The tick is left out of the button's spoken name, as "pressed" already says it. |
| Sets ribbon | The Sets ribbon sits after Scripts, as both are prepared before game night. Night and Day keep keys 2 and 3; with ten ribbons, `0` opens the tenth (Past games). |
| Set copied into a game | A game copies its set's characters and details when the set is chosen, and keeps the set's id. Edits to the set pass on while the game is still in setup; once it starts, the game keeps its copy, so its history never changes. Answers that need real players (red herring, grandchild and so on) stay with the game when the set changes. A deleted set leaves the game's copy in place. |
| Save the game as a set | Dropped: Setup no longer changes characters, so a game is always the same as a set. **Duplicate** in the Sets tab covers making a variation. |
| Played count | Goes up by one when a game using the set starts its first night. Before this, nothing counted plays. |
| Setup numbers on sets | Sets now keep `setupNumbers` (extra Village Idiots, the Xaan's X, Legion), as games do. Record version 2; stored and backed-up sets are migrated with an empty list. |
| Quick edits to a set | Set writes run one at a time, and character picks are applied to the saved set rather than to what the screen showed, so quick clicks never lose a pick. |
| Players added quickly | Seat writes run one at a time and the name box clears before saving, so adding players quickly never loses a name. Found by the screen tests. |
| Removing a game | Only a game that hasn't started can be removed; a started game is part of the night's history. It is a soft delete (a backup can bring it back) with no undo button, as the owner asked. The games after it are renumbered so there is no gap, and the game before it is opened. |
| Taking a name off the list | A soft delete of the player record. Past games keep the name. Typing the name again brings the same record back, so a returning player's history stays together. Low stakes, so no confirmation. |
| Picking a suggested name | Clicking a name, or Enter on a highlighted one, adds that player straight away. To add someone on the list as a Traveller, type the name and press **Add as Traveller**. |
| Same name twice | Adding a name already seated in the game (any capitals) is refused with a message suggesting something like "Sam B", because both seats would share one player record. |
| Deleting read-aloud texts | A soft delete behind a "Yes, delete" step, because the owner's speeches would only come back from a backup. A deleted text included with the site is not added back on the next load. |
| Copy seats | Offered from the game just before this one (by number), so game 1 has no button. |
| Save and close | Sets still save as you type. **Save and close** waits for any change still being written, says "Saved", and goes back to the list. It sits beside the name and at the bottom. |
| Draws when the set changes | Choosing a different set clears every non-Traveller draw. Editing the game's own set clears only draws whose character left the set, or whose stand-in changed (the Drunk now thinks they're the Empath, not the Chef). Travellers keep theirs. |
| Night step wording | The card leads with the official reminder for tonight (first night or other nights). The site's own paraphrases were removed. A site line stays only where tonight's situation changes things: the Po charged up, the Lunatic's believed Demon, Minion and Demon info with names. |
| Input wording | Each input starts with whose choice it is: "Their choice:" when recording what the player pointed to, "Your choice:" when the Storyteller decides, and "The Demon's choice:" for the Barber swap. |
| New Demon at night | The Imp's star-pass and the Fang Gu's jump mark the new Demon with the night it changed. That night their step is greyed: "They choose from tomorrow night." A Minion who becomes the Imp in the day is not marked, so they act that night as normal. |
| Fang Gu jump | After **Do the jump**, the old Fang Gu's step says to put them to sleep, then wake the new Fang Gu and show YOU ARE, the Fang Gu token and a thumbs-down, as the official reminder says. The jumped-to Outsider is not offered as a Dawn death. |
| Second Demon in a night | When another Demon has already chosen tonight, the card warns and names who chose whom. It doesn't block: a Pit-Hag can make a second Demon, and then deaths are up to the Storyteller. |
| Day timer | One timer, the day timer, then **Go to nominations**. The group-talk timer, its setting and the day sound slot are gone. The night sound and bell are unchanged. |
| Gossip log speaker | Seats in the Day circle always open the player panel (or answer the nomination question). The Gossip log has its own "Who said it" list, so the "Seat opens player / Seat starts gossip" switch is gone. |
| Dead seats in the circle | A dead player's token is filled with the page colour instead of being see-through, so the ring line doesn't cross it. It keeps its dashed border. |

## Quiz

| Topic | Decision |
|---|---|
| Basis | Written questions were checked against the official ability and jinx text in `roles.json` and `jinxes.json`, not against each wiki page, so every written question is marked `derived`. Generated questions restate official data and are marked `stated`. Each still links to the wiki page for the characters involved. |
| Uncertain questions | Questions whose answer depends on a ruling the official text does not settle were removed rather than guessed. |
| Generated questions | One hard question per official jinx and easy first-night order questions are generated from the official data, so they stay current after `npm run update-data`. The generated setup-change questions were dropped: a setup change isn't a scenario on a board, and the written easy questions already teach each Outsider modifier. |
| Generated boards | A jinx or night-order board seats the characters it is about, then fills to 7 seats with quiet characters (Chef, Soldier, Virgin, Slayer, Saint, Mayor, Undertaker, Ravenkeeper) and adds the Imp if there is no Demon. Fabled and Loric are never seated. |
| Board names | Each question takes names from `names.json` in an order fixed by a hash of its id, so the same question always has the same players, and different questions have different ones. |
| Character text on the board | Asked for by the owner: the abilities show as a list under the question, in seat order, with the characters the question is about in red, plus a tooltip on each seat. Printing the text on the seats themselves would be unreadably small at 1366×650. Characters a question is about that have no seat (Fabled) are listed too. |
| Right and wrong colours | Asked for by the owner: after answering, the right option turns green and a wrong choice red with a dashed border, and the result line is tinted to match with ✓ or ✗, so it never relies on colour alone. New tokens `--right-line`, `--right-fill`, `--wrong-line` and `--wrong-fill` in both themes. The old styles used two colour names that did not exist (`--good-ink`, `--paper`), so they had shown no colour; `--paper` in the error screen and the character search was fixed too. |
| Boards without a Demon | The validator accepts a board with no Demon when the Atheist, the Summoner, or Lil' Monsta's babysitter is on it. |
| Highlighted seats | After answering, the seats a question is about get a gold ring, a new `--highlight` token in both themes. A thicker border alone looked too like an evil seat. The same ring now marks the active seat on the Night tab. |
| Spaced repetition | Five boxes: 10 minutes, 1 day, 3 days, 7 days, 21 days. A wrong answer goes back to the first box. Due misses come first, then unseen questions, then due ones. |
| Flagged Barber question | The board's Demon became the No Dashii. With the Fang Gu, its first Outsider kill turns the Barber into the Fang Gu, so the Barber never dies. The No Dashii doesn't poison the Barber (an Outsider). |
| Flagged Clockmaker question | The Demon became the Fang Gu so the easy question isn't changed by the Vortox, which has its own hard question. "0" was replaced by "4": the Demon and a Minion can't be 0 steps apart. |
| Old flags | A flag on a removed question stays in the Flagged list under its id until the owner removes it; nothing is deleted from the owner's data. |
| Kept night questions | Questions where the ability decides the timing stay, such as the Ravenkeeper only waking when killed at night, the Zombuul not killing after a day death, or when the Poisoner's poison wears off. |
| Swapping background seats | Only seats the question never names, highlights or takes a reminder from. In written questions, both the old and new character must be on a short hand-checked list of harmless ones (Savant, Artist, Slayer, Fisherman, Alsaahir, Virgin, Saint, Mutant, Goblin), so the answer can't change; otherwise the question is skipped. Jinx questions may use any character, because the answer is the jinx text. |

## Past games

| Topic | Decision |
|---|---|
| What counts | Every game that has started appears, including one in progress. Stats use the players' final state. |
| Players | A player is matched by name, ignoring case, so stats follow a person across games. |
| Rates | No percentage is shown for fewer than 3 games, and every percentage says how many games it comes from ("67% of 3"). Below that, the plain count is shown. |
| Survived | Alive at the end of the game. |
| Character wins | A character's team won when the winner matches that player's final alignment. |
| Used a lot lately | A character in 3 or more of the last 6 recorded games. |
| Replay | Steps through the state after each event. Bookkeeping events (acknowledgements, step reordering, flags, tags) are not listed. |

## Screens and behaviour

| Topic | Decision |
|---|---|
| Step drafts | Half-made choices on a night step are kept in `localStorage` per game, not IndexedDB: they are short-lived, only matter on this device, and must survive a reload instantly. |
| Cover and early Escape | Escape pressed before a game finishes loading counts as opening the book, so the cover does not appear late. Focus moves to the cover while it is shown and back afterwards. |
| Off-phase pages | Night by day, or Day at night, keeps the player circle on the left with a button to the right tab. |
| Corner buttons | The settings and close-the-book buttons sit on a page-coloured background, and list pages end with space for them, so lists never run underneath. |
| Seat names | Long character names break with a hyphen in small seats (15 players) instead of spilling out. |
| Backup reminder | Shown when data has changed and there has never been a backup, or the last one is 30 or more days old. |
| No bundled sounds | The owner asked to remove the default night and bell sounds (2026-12-29). A slot with no file stays silent; Settings says "No sound" and hides Test until a file is chosen. The unused day sound went too. |
| Character order | The owner asked for characters A to Z (2026-12-29). The Characters tab sorts A to Z with a "By type" option for the old order; Scripts sorts A to Z within each type. Names compare ignoring case and accents. Night order lists are unchanged. |
| User guide in the app | Settings, Help shows `docs/USER_GUIDE.md`, bundled into the site and drawn by a small Markdown renderer, so there is one guide to keep up to date. |

## Checks and tooling

| Topic | Decision |
|---|---|
| Privacy check | `scripts/check-private.ts` takes a 48-character slice from the middle of every string longer than that in the starter file (official ability and flavour text excluded) and fails if any appears in tracked files, new files git would add, or `dist/`. It also fails on any path in `private/` and on file names matching private sounds. A unit test checks the logic and that git ignores `private/`. |
| Wiki links | `scripts/check-wiki-links.ts` checks the format offline. With `--online` it asks the wiki for each page, slowly. Run on 2026-12-25: all 181 links exist. |
| Contrast | The screen test checks WCAG AA contrast (4.5:1, 3:1 for large text) with its own small checker instead of adding an accessibility library. It also checks that every control has a name. |
| Chromebook profile | The performance test slows the CPU 4× and the network to about 9 Mbps with 40 ms latency. First load: 0.9 to 1.1 s. Clicks: under 50 ms. |
| Deploy | GitHub Actions on Node 24 runs every check and the screen tests, then deploys to Pages. Pages has to be switched to "GitHub Actions" once in the repository settings. |
| Vite config | `vite.config.ts` imports `src/config/site.ts` with its extension, as Vite's native config loader will require; `tsconfig.node.json` allows that. |
