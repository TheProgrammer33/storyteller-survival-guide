// Reading and writing one game: its record, seats and event log, turned into engine setup and events.
import { eventFromRecord, eventToRecord, type EngineEvent } from '../rules/events';
import type { GameSetup } from '../rules/state/gameSetup';
import { nowIso } from '../utils/time';
import { newId } from '../utils/ids';
import { getDatabase } from './database';
import { repositories } from './repositories';
import type { Game, GameEventRecord, GameNight, Seat } from './schemas/game';
import type { Script } from './schemas/content';
import { readSetting, writeSetting } from './settingsStore';

export interface GameBundle {
  game: Game;
  night: GameNight | undefined;
  script: Script | undefined;
  seats: Seat[];
  events: GameEventRecord[];
}

/** Loads everything about one game. */
export async function loadGame(gameId: string): Promise<GameBundle | undefined> {
  const game = await repositories.games.get(gameId);
  if (!game || game.deletedAt) return undefined;
  const [night, script, seats, events] = await Promise.all([
    repositories.gameNights.get(game.nightId),
    repositories.scripts.get(game.scriptId),
    repositories.seats.where('gameId', gameId),
    repositories.gameEvents.where('gameId', gameId),
  ]);
  return {
    game,
    night,
    script,
    seats: seats.sort((first, second) => first.index - second.index),
    events: events.sort((first, second) => first.sequence - second.sequence),
  };
}

/** The edition used for night order and help: the script's base edition, or its own id. */
export function editionOf(script: Script | undefined, game: Game): string {
  if (!script) return game.scriptId;
  if (script.source === 'official') return script.id;
  return script.basedOn ?? script.id;
}

/** The engine's view of a game's fixed facts. */
export function setupFromBundle(bundle: GameBundle): GameSetup {
  return {
    scriptEdition: editionOf(bundle.script, bundle.game),
    playerCount: bundle.seats.filter((seat) => !seat.isTraveller).length || (bundle.game.playerCount ?? 0),
    characters: bundle.game.characters,
    demonBluffs: bundle.game.demonBluffs,
    fabled: bundle.game.fabled,
    seats: bundle.seats.map((seat) => ({
      index: seat.index,
      name: seat.name,
      characterId: seat.characterId,
      believedId: seat.believedId,
      isTraveller: seat.isTraveller,
      travellerAlignment: seat.travellerAlignment,
    })),
  };
}

export function engineEvents(records: readonly GameEventRecord[]): EngineEvent[] {
  return records.map((record) => eventFromRecord(record.type, record.payload));
}

/** Appends events to a game's log in one transaction. Saved at once: nothing is lost on reload. */
export async function appendEvents(gameId: string, events: readonly EngineEvent[]): Promise<void> {
  if (events.length === 0) return;
  const database = getDatabase();
  await database.transaction('rw', database.gameEvents, database.games, database.settings, async () => {
    const all = await database.gameEvents.where('gameId').equals(gameId).toArray();
    let sequence = all.reduce((highest, record) => Math.max(highest, record.sequence), 0);
    const batchId = newId();
    for (const event of events) {
      sequence += 1;
      const { type, payload } = eventToRecord(event);
      await repositories.gameEvents.create({ gameId, sequence, type, payload, batchId });
    }
    const game = await repositories.games.get(gameId);
    if (game) {
      const status = events.some((event) => event.type === 'game-end') ? 'finished' : events.some((event) => event.type === 'game-reopen') ? 'playing' : game.status;
      const startedAt = game.startedAt ?? (events.some((event) => event.type === 'phase') ? nowIso() : null);
      const endedAt = status === 'finished' ? (game.endedAt ?? nowIso()) : game.endedAt;
      if (status !== game.status || startedAt !== game.startedAt || endedAt !== game.endedAt) {
        await repositories.games.put({ ...game, status: game.status === 'setup' && startedAt ? 'playing' : status, startedAt, endedAt });
      }
    }
  });
}

/** Undo removes the last event (soft delete, so it can still be found in a backup). Returns the undone event. */
export async function undoLastEvent(gameId: string): Promise<GameEventRecord | undefined> {
  const events = await repositories.gameEvents.where('gameId', gameId);
  const last = events.sort((first, second) => second.sequence - first.sequence)[0];
  if (!last) return undefined;
  await repositories.gameEvents.remove(last.id);
  return last;
}

/** Undoes every event written at the same moment as the last one (a step that wrote several events). */
export async function undoLastAction(gameId: string): Promise<number> {
  const events = (await repositories.gameEvents.where('gameId', gameId)).sort((first, second) => second.sequence - first.sequence);
  const last = events[0];
  if (!last) return 0;
  const batch = last.batchId ? events.filter((event) => event.batchId === last.batchId) : [last];
  for (const event of batch) await repositories.gameEvents.remove(event.id);
  return batch.length;
}

/** Replaces the whole event log (used when an old event is edited and the rest replayed). */
export async function replaceEvents(gameId: string, events: readonly EngineEvent[]): Promise<void> {
  const existing = await repositories.gameEvents.where('gameId', gameId);
  for (const record of existing) await repositories.gameEvents.remove(record.id);
  await appendEvents(gameId, events);
}

export async function currentGameId(): Promise<string | null> {
  return readSetting('currentGameId');
}

export async function setCurrentGame(gameId: string | null): Promise<void> {
  await writeSetting('currentGameId', gameId);
}

/** Saves the seats of a game, replacing what was there. */
type SeatFields = Omit<Seat, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'schemaVersion' | 'gameId'>;

// Seat writes run one at a time, so quick clicks (adding players fast) never work from an out-of-date list.
let seatQueue: Promise<unknown> = Promise.resolve();
function queueSeatWrite<T>(work: () => Promise<T>): Promise<T> {
  const next = seatQueue.then(work, work);
  seatQueue = next.catch(() => undefined);
  return next;
}

/** Adds a seat after the last one, reading the saved seats first. */
export function appendSeat(gameId: string, seat: Omit<SeatFields, 'index'>): Promise<void> {
  return queueSeatWrite(async () => {
    const existing = await repositories.seats.where('gameId', gameId);
    const index = existing.reduce((highest, old) => Math.max(highest, old.index + 1), 0);
    await repositories.seats.create({ ...seat, index, gameId });
  });
}

export function saveSeats(gameId: string, seats: SeatFields[]): Promise<void> {
  return queueSeatWrite(() => writeSeats(gameId, seats));
}

async function writeSeats(gameId: string, seats: SeatFields[]): Promise<void> {
  const existing = await repositories.seats.where('gameId', gameId);
  const byIndex = new Map(existing.map((seat) => [seat.index, seat]));
  for (const seat of seats) {
    const old = byIndex.get(seat.index);
    if (old) await repositories.seats.put({ ...old, ...seat, gameId, deletedAt: null });
    else await repositories.seats.create({ ...seat, gameId });
    byIndex.delete(seat.index);
  }
  for (const leftover of byIndex.values()) await repositories.seats.purge(leftover.id);
}
