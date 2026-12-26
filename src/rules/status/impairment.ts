// Whether a player is drunk or poisoned right now, and why (spec section 11: always give text reasons).
import { roleName } from '../../official/roles';
import type { GameState } from '../types';
import { activeEffects } from './effects';
import { playerAt } from './players';

export interface Impairment {
  drunk: string[];
  poisoned: string[];
  /** True if the player is not really the character they act as (Drunk, Lunatic, Marionette). */
  notRealCharacter: string | null;
}

/** Internal check with a guard against effects that pause each other in a loop. */
export function isImpairedInternal(state: GameState, seat: number, visited: Set<number>): boolean {
  if (visited.has(seat)) return false;
  const nextVisited = new Set(visited).add(seat);
  return activeEffects(state, nextVisited).some(
    (effect) => effect.target === seat && (effect.kind === 'drunk' || effect.kind === 'poisoned'),
  );
}

/** The reasons a player is drunk or poisoned. */
export function impairmentOf(state: GameState, seat: number): Impairment {
  const player = playerAt(state, seat);
  const effects = activeEffects(state).filter((effect) => effect.target === seat);
  const describe = (label: string, sourceCharacter: string | undefined) =>
    sourceCharacter ? `${label} (${roleName(sourceCharacter)})` : label;
  let notRealCharacter: string | null = null;
  if (player?.believedId && player.characterId && player.believedId !== player.characterId) {
    notRealCharacter = `${player.name} is really the ${roleName(player.characterId)}, not the ${roleName(player.believedId)}`;
  }
  return {
    drunk: effects.filter((effect) => effect.kind === 'drunk').map((effect) => describe(effect.label, effect.source?.characterId)),
    poisoned: effects
      .filter((effect) => effect.kind === 'poisoned')
      .map((effect) => describe(effect.label, effect.source?.characterId)),
    notRealCharacter,
  };
}

/** True if the player is drunk or poisoned. */
export function isImpaired(state: GameState, seat: number): boolean {
  return isImpairedInternal(state, seat, new Set());
}

/** True if the player's ability does not really work: drunk, poisoned, or not truly the character. */
export function abilityFails(state: GameState, seat: number): boolean {
  const impairment = impairmentOf(state, seat);
  return impairment.drunk.length > 0 || impairment.poisoned.length > 0 || impairment.notRealCharacter !== null;
}

/** One sentence on why the ability fails, or null. */
export function abilityFailReason(state: GameState, seat: number): string | null {
  const impairment = impairmentOf(state, seat);
  const name = playerAt(state, seat)?.name ?? 'This player';
  if (impairment.notRealCharacter) return impairment.notRealCharacter + '.';
  if (impairment.poisoned.length) return `${name} is poisoned: ${impairment.poisoned.join(', ')}.`;
  if (impairment.drunk.length) return `${name} is drunk: ${impairment.drunk.join(', ')}.`;
  return null;
}
