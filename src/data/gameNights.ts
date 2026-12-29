// Game nights and new games: create, copy and update (spec section 7).
import { todayDate } from '../utils/time';
import { repositories } from './repositories';
import type { Game, GameNight } from './schemas/game';
import { readSetting, writeSetting } from './settingsStore';
import { setCurrentGame } from './gameSession';
import { saveSeats } from './seatWrites';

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

/** True while a game can be taken off the night: it hasn't started. */
export function canRemoveGame(game: Game): boolean {
  return game.status === 'setup' && game.startedAt === null;
}

/** Numbers a night's games 1, 2, 3 in order, so a removed game leaves no gap. */
async function renumberGames(nightId: string): Promise<void> {
  const games = (await repositories.games.where('nightId', nightId))
    .sort((first, second) => first.number - second.number || first.createdAt.localeCompare(second.createdAt));
  for (const [index, game] of games.entries()) {
    if (game.number !== index + 1) await repositories.games.update(game.id, { number: index + 1 });
  }
}

/** Takes a game that hasn't started off its night (a soft delete), and picks the game before it. */
export async function removeGame(game: Game): Promise<void> {
  if (!canRemoveGame(game)) return;
  await repositories.games.remove(game.id);
  await renumberGames(game.nightId);
  const remaining = await gamesOfNight(game.nightId);
  const before = remaining.filter((other) => other.number < game.number).at(-1) ?? remaining[0];
  await setCurrentGame(before?.id ?? null);
}

/** The game just before this one on the same night, to copy seats from. */
export function previousGame(game: Game, gamesTonight: Game[]): Game | undefined {
  return gamesTonight.filter((other) => other.number < game.number).at(-1);
}

/** Copies seats (names only, no characters) from another game, such as the night's previous game. */
export async function copySeatsFrom(fromGameId: string, toGameId: string): Promise<void> {
  const seats = (await repositories.seats.where('gameId', fromGameId)).sort((first, second) => first.index - second.index);
  await saveSeats(toGameId, seats.map((seat, index) => ({
    index, playerId: seat.playerId, name: seat.name, characterId: null, believedId: null, isTraveller: seat.isTraveller, travellerAlignment: null,
  })));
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
