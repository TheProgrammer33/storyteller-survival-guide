// Writing a game's seats, one write at a time, so quick clicks (adding players fast) never use an out-of-date list.
import { repositories } from './repositories';
import type { Seat, SetupCharacter } from './schemas/game';

type SeatFields = Omit<Seat, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'schemaVersion' | 'gameId'>;

let seatQueue: Promise<unknown> = Promise.resolve();
function queueSeatWrite<T>(work: () => Promise<T>): Promise<T> {
  const next = seatQueue.then(work, work);
  seatQueue = next.catch(() => undefined);
  return next;
}

/** Adds a seat after the last one, reading the saved seats first (spec section 7, step 3). */
export function appendSeat(gameId: string, seat: Omit<SeatFields, 'index'>): Promise<void> {
  return queueSeatWrite(async () => {
    const existing = await repositories.seats.where('gameId', gameId);
    const index = existing.reduce((highest, old) => Math.max(highest, old.index + 1), 0);
    await repositories.seats.create({ ...seat, index, gameId });
  });
}

/** Saves the seats of a game, replacing what was there (spec section 7, step 3). */
export function saveSeats(gameId: string, seats: SeatFields[]): Promise<void> {
  return queueSeatWrite(async () => {
    const existing = await repositories.seats.where('gameId', gameId);
    const byIndex = new Map(existing.map((seat) => [seat.index, seat]));
    for (const seat of seats) {
      const old = byIndex.get(seat.index);
      if (old) await repositories.seats.put({ ...old, ...seat, gameId, deletedAt: null });
      else await repositories.seats.create({ ...seat, gameId });
      byIndex.delete(seat.index);
    }
    for (const leftover of byIndex.values()) await repositories.seats.purge(leftover.id);
  });
}

/** True when a recorded draw still fits the characters: same character, and the same one it stands in for. */
function drawStillFits(seat: Seat, characters: SetupCharacter[]): boolean {
  const entry = characters.find((character) => character.characterId === seat.characterId);
  return Boolean(entry) && (seat.believedId === null || seat.believedId === (entry?.believes ?? seat.believedId));
}

/**
 * Clears "who drew what" for seats whose draw no longer fits the game's characters (spec section 7, step 4).
 * Travellers keep theirs: they are not dealt from the set.
 */
export function clearDrawsNotIn(gameId: string, characters: SetupCharacter[]): Promise<void> {
  return queueSeatWrite(async () => {
    for (const seat of await repositories.seats.where('gameId', gameId)) {
      if (seat.isTraveller || seat.characterId === null || drawStillFits(seat, characters)) continue;
      await repositories.seats.update(seat.id, { characterId: null, believedId: null });
    }
  });
}

/** Clears every non-Traveller draw, for a game that switches to another set. */
export function clearAllDraws(gameId: string): Promise<void> {
  return clearDrawsNotIn(gameId, []);
}
