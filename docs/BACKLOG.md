# Backlog

Ideas for later, from section 17 of the spec. **Do not build these** without the owner's go-ahead.

1. Phone companion for the Storyteller: synced note-taking with fewer features.
2. Players take their own notes, which the Storyteller can read but other players can't.
3. Live sync between devices, using an online database behind the interfaces in `src/data/`. Every record already has
   `id`, `createdAt`, `updatedAt`, `deletedAt` and `schemaVersion` for this.
4. Private hosting with an email login.
5. Going properly public, after approval from The Pandemonium Institute.
6. Full smart help for experimental characters, starting with the "want to try" list.
7. AI-written quiz questions.
8. Discord links, such as the game date poll.

Importing past games was removed from this list: the owner decided on 2026-12-25 that past games are never imported
(see `DECISIONS.md`).

## Found during the build

Smaller follow-ups noticed while building, not in the spec:

| Idea | Why |
|---|---|
| Split the larger screen files (`GameSetupSections.tsx`, `PastGamesTab.tsx`) by section | They are past the ~250-line guide in `CLAUDE.md` |
| Character modules for more experimental characters | Most use the generic module today (backlog item 6) |
| Ribbons spread across the full width at 1920×1080 | They keep their 1366 width and sit to the left; it looks fine but could use the space |
