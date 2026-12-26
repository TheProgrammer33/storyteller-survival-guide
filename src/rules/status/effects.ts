// Which effects are active right now: stored effects plus ones computed from character abilities.
import { allModules } from '../characters/registry';
import type { Effect, GameState } from '../types';
import { playerAt, registersDead } from './players';
import { isImpairedInternal } from './impairment';

/** Effects computed from ongoing abilities, such as the No Dashii poisoning its Townsfolk neighbors. */
export function ongoingEffects(state: GameState): Effect[] {
  const computed: Effect[] = [];
  for (const module of allModules()) {
    if (!module.ongoingEffects) continue;
    for (const owner of state.players.filter((player) => player.characterId === module.id)) {
      computed.push(...module.ongoingEffects(state, owner));
    }
  }
  return computed;
}

/**
 * Why an effect is not working now, or null if it is. An effect pauses while its source is drunk, poisoned
 * or dead when the rules say so (spec section 11).
 */
export function effectPauseReason(state: GameState, effect: Effect, visited: Set<number> = new Set()): string | null {
  const sourceSeat = effect.source?.seat;
  if (sourceSeat === null || sourceSeat === undefined) return null;
  const source = playerAt(state, sourceSeat);
  if (!source) return null;
  if (effect.endsOnSourceDeath && registersDead(source)) return `${source.name} is dead`;
  if (source.characterId !== effect.source?.characterId && effect.endsOnSourceDeath) return `${source.name} is no longer that character`;
  if (effect.pausesWhileSourceImpaired && isImpairedInternal(state, sourceSeat, visited)) {
    return `${source.name} is drunk or poisoned`;
  }
  return null;
}

/** Stored and computed effects that are working right now. */
export function activeEffects(state: GameState, visited: Set<number> = new Set()): Effect[] {
  return [...state.effects, ...ongoingEffects(state)].filter((effect) => effectPauseReason(state, effect, visited) === null);
}

/** Active effects of one kind on one player. */
export function activeEffectsOn(state: GameState, seat: number, kind?: Effect['kind']): Effect[] {
  return activeEffects(state).filter((effect) => effect.target === seat && (!kind || effect.kind === kind));
}
