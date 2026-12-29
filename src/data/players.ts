// The list of known player names that Setup suggests (spec section 7, step 3).
import { repositories } from './repositories';
import type { Player } from './schemas/game';

function sameName(first: string, second: string): boolean {
  return first.trim().localeCompare(second.trim(), undefined, { sensitivity: 'base' }) === 0;
}

/** Known names, alphabetical, leaving out anyone already seated in this game. */
export function suggestedNames(players: Player[], seatedNames: string[]): string[] {
  return players
    .map((player) => player.name)
    .filter((name) => !seatedNames.some((seated) => sameName(seated, name)))
    .sort((first, second) => first.localeCompare(second, undefined, { sensitivity: 'base' }));
}

/** True when the name is already used by a seat in this game. */
export function isNameSeated(name: string, seatedNames: string[]): boolean {
  return seatedNames.some((seated) => sameName(seated, name));
}

/** Finds or creates a Player record for a typed name. A name taken off the list comes back, keeping its history. */
export async function playerForName(name: string): Promise<Player> {
  const trimmed = name.trim();
  const existing = (await repositories.players.listIncludingDeleted()).find((player) => sameName(player.name, trimmed));
  if (!existing) return repositories.players.create({ name: trimmed });
  if (existing.deletedAt !== null) await repositories.players.restore(existing.id);
  return existing;
}

/** Takes a name off the suggestion list. Past games keep the name; typing it again brings it back. */
export async function removePlayerFromList(name: string): Promise<void> {
  const player = (await repositories.players.list()).find((candidate) => sameName(candidate.name, name));
  if (player) await repositories.players.remove(player.id);
}
