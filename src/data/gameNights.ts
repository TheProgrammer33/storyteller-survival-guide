// Game nights and new games: create, copy and update (spec section 7).
import { todayDate } from '../utils/time';
import { repositories } from './repositories';
import type { Game, GameNight, Player } from './schemas/game';
import type { CharacterSet } from './schemas/content';
import { readSetting, writeSetting } from './settingsStore';
import { saveSeats, setCurrentGame } from './gameSession';

/** The owner's checklist for "Before people arrive": the edited template, or the imported checklist. */
export async function checklistTemplate(): Promise<string[]> {
  const saved = await readSetting('checklistTemplate');
  if (saved.length) return saved;
  const imported = (await repositories.checklists.list()).find((checklist) => checklist.phase === 'before-people-arrive');
  return imported?.items ?? ['Set up the room', 'Chairs in a circle', 'Grimoire and tokens ready', 'Character holders filled', 'Sound and timer checked'];
}

/** Starts tonight's game night, with the checklist reset. */
export async function startGameNight(date = todayDate()): Promise<GameNight> {
  const template = await checklistTemplate();
  const night = await repositories.gameNights.create({
    date,
    announcements: '',
    themeTextId: null,
    checklist: template.map((text) => ({ text, done: false })),
    imported: false,
    needsReview: [],
  });
  await writeSetting('currentNightId', night.id);
  return night;
}

export async function gamesOfNight(nightId: string): Promise<Game[]> {
  return (await repositories.games.where('nightId', nightId)).sort((first, second) => first.number - second.number);
}

/** Adds a game to a night and makes it the current game. */
export async function newGame(nightId: string, scriptId = 'tb', playerCount = 8): Promise<Game> {
  const existing = await gamesOfNight(nightId);
  const game = await repositories.games.create({
    nightId,
    number: existing.reduce((highest, game) => Math.max(highest, game.number), 0) + 1,
    scriptId,
    playerCount,
    characters: [],
    demonBluffs: [],
    fabled: [],
    travellers: [],
    setupNumbers: {},
    status: 'setup',
    result: null,
    imported: false,
    startedAt: null,
    endedAt: null,
    needsReview: [],
  });
  await setCurrentGame(game.id);
  return game;
}

export async function updateGame(gameId: string, changes: Partial<Game>): Promise<void> {
  await repositories.games.update(gameId, changes);
}

/** Copies seats (names only, no characters) from another game, such as game 1 of the night. */
export async function copySeatsFrom(fromGameId: string, toGameId: string): Promise<void> {
  const seats = (await repositories.seats.where('gameId', fromGameId)).sort((first, second) => first.index - second.index);
  await saveSeats(toGameId, seats.map((seat, index) => ({
    index, playerId: seat.playerId, name: seat.name, characterId: null, believedId: null, isTraveller: seat.isTraveller, travellerAlignment: null,
  })));
}

/** Finds or creates a Player record for a typed name, so names can be picked later. */
export async function playerForName(name: string): Promise<Player> {
  const trimmed = name.trim();
  const existing = (await repositories.players.list()).find((player) => player.name.toLowerCase() === trimmed.toLowerCase());
  return existing ?? repositories.players.create({ name: trimmed });
}

/** Characters used in the most recent finished games, with how many games ago (1 = last game). */
export async function recentlyUsedCharacters(beforeGameId: string, gameCount: number): Promise<Record<string, number>> {
  const games = (await repositories.games.list())
    .filter((game) => game.id !== beforeGameId && game.characters.length > 0)
    .sort((first, second) => (second.endedAt ?? second.createdAt).localeCompare(first.endedAt ?? first.createdAt))
    .slice(0, gameCount);
  const used: Record<string, number> = {};
  games.forEach((game, index) => {
    for (const character of game.characters) used[character.characterId] ??= index + 1;
  });
  return used;
}

/** Loads a character set into a game in setup. */
export async function loadSetIntoGame(set: CharacterSet, gameId: string): Promise<void> {
  await updateGame(gameId, {
    scriptId: set.scriptId,
    playerCount: set.playerCount,
    characters: set.characters.map((character) => ({ ...character })),
    demonBluffs: set.demonBluffs,
    fabled: set.fabled,
    fromSetKey: set.id,
  });
}

/** Saves the current game's characters as a new character set. */
export async function saveGameAsSet(game: Game, title: string): Promise<CharacterSet> {
  return repositories.characterSets.create({
    title,
    scriptId: game.scriptId,
    playerCount: game.playerCount,
    characters: game.characters,
    demonBluffs: game.demonBluffs,
    fabled: game.fabled,
    notes: '',
    playedCount: 0,
    isIdea: false,
    needsReview: [],
  });
}
