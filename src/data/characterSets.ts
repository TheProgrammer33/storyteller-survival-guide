// Character sets: create, duplicate, edit and use them in a game (spec section 7, Character sets).
import { charactersFromSet } from '../rules/setup/setCharacters';
import { repositories } from './repositories';
import { clearAllDraws, clearDrawsNotIn } from './seatWrites';
import type { CharacterSet } from './schemas/content';
import type { Game } from './schemas/game';

/** Creates an empty set, ready to edit in the Sets tab. */
export async function createCharacterSet(scriptId = 'tb', playerCount = 8): Promise<CharacterSet> {
  return repositories.characterSets.create({
    title: 'New set', scriptId, playerCount, characters: [], demonBluffs: [], fabled: [], setupNumbers: {},
    notes: '', playedCount: 0, isIdea: false, needsReview: [],
  });
}

/** Copies a set under a new title, as never played. */
export async function duplicateCharacterSet(set: CharacterSet): Promise<CharacterSet> {
  const { title, scriptId, playerCount, characters, demonBluffs, fabled, setupNumbers, notes, isIdea } = set;
  return repositories.characterSets.create({
    title: `${title} (copy)`, scriptId, playerCount, characters, demonBluffs, fabled, setupNumbers, notes, isIdea,
    playedCount: 0, needsReview: [],
  });
}

/** True while a game can still follow its set: it hasn't started. */
function followsSet(game: Game, setId: string): boolean {
  return game.fromSetKey === setId && game.status === 'setup' && game.startedAt === null;
}

/** What a game takes from its set. Answers that need real players stay with the game. */
function gameChangesFromSet(set: CharacterSet, game: Game): Partial<Game> {
  const playerCount = set.playerCount ?? game.playerCount ?? 0;
  return {
    scriptId: set.scriptId,
    playerCount: set.playerCount,
    characters: charactersFromSet(set.characters, game.fromSetKey === set.id ? game.characters : [], playerCount),
    demonBluffs: set.demonBluffs,
    fabled: set.fabled,
    setupNumbers: set.setupNumbers,
    fromSetKey: set.id,
  };
}

export type SetChanges = Partial<CharacterSet> | ((current: CharacterSet) => Partial<CharacterSet>);

// Set writes run one at a time, and a change can be worked out from the saved set, so quick clicks never lose one.
let setWrites: Promise<unknown> = Promise.resolve();

/** Saves changes to a set, and passes them on to any game still in setup that uses it. */
export function updateCharacterSet(setId: string, changes: SetChanges): Promise<void> {
  const write = setWrites.then(async () => {
    const current = await repositories.characterSets.get(setId);
    if (!current) return;
    const set = await repositories.characterSets.put({ ...current, ...(typeof changes === 'function' ? changes(current) : changes) });
    const games = (await repositories.games.list()).filter((game) => followsSet(game, setId));
    for (const game of games) await passSetToGame(set, game);
  });
  setWrites = write.catch(() => undefined);
  return write;
}

/** Waits until every set change made so far is saved. */
export function setChangesSaved(): Promise<unknown> {
  return setWrites;
}

/** Gives a game its set's characters, and clears any draw in "Who drew what" that no longer fits. */
async function passSetToGame(set: CharacterSet, game: Game): Promise<void> {
  const changes = gameChangesFromSet(set, game);
  await repositories.games.update(game.id, changes);
  await clearDrawsNotIn(game.id, changes.characters ?? []);
}

/** Uses a set for a game in setup. Switching to another set clears every draw (spec section 7, step 1). */
export async function chooseSetForGame(set: CharacterSet, gameId: string): Promise<void> {
  const game = await repositories.games.get(gameId);
  if (!game) return;
  if (game.fromSetKey && game.fromSetKey !== set.id) await clearAllDraws(gameId);
  await passSetToGame(set, game);
}

/** Counts one more play of the set a game came from. Called once, when the game starts. */
export async function countSetPlayed(game: Game): Promise<void> {
  if (!game.fromSetKey) return;
  const set = await repositories.characterSets.get(game.fromSetKey);
  if (set) await repositories.characterSets.put({ ...set, playedCount: set.playedCount + 1 });
}
