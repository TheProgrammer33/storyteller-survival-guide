// Helpers for reactions that fire after a death: find recent deaths and count who was alive then.
import type { DeathRecord, GameState } from '../types';
import { playerAt } from '../status/players';

export interface IndexedDeath {
  index: number;
  death: DeathRecord;
}

/** Every death with its position in the log, so a prompt key stays stable. */
export function indexedDeaths(state: GameState): IndexedDeath[] {
  return state.deaths.map((death, index) => ({ index, death }));
}

/** Deaths of players whose real character (now) is the given one. */
export function deathsOfCharacter(state: GameState, characterId: string): IndexedDeath[] {
  return indexedDeaths(state).filter(({ death }) => playerAt(state, death.seat)?.characterId === characterId);
}

/** Living non-Travellers just before the death at `index`. */
export function livingBeforeDeath(state: GameState, index: number): number {
  const livingNow = state.players.filter((player) => player.alive && !player.apparentlyDead && !player.isTraveller).length;
  const laterDeaths = state.deaths.slice(index).filter((death) => !playerAt(state, death.seat)?.isTraveller).length;
  return livingNow + laterDeaths;
}

/** True if the prompt was already handled. */
export function isAcknowledged(state: GameState, key: string): boolean {
  return state.acknowledged.includes(key);
}
