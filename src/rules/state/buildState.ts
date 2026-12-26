// Replays a game's events from setup, and compares two replays to warn about what an edit changed.
import type { EngineEvent } from '../events';
import type { GameState } from '../types';
import type { GameSetup } from './gameSetup';
import { initialState } from './initialState';
import { reduce } from './reduce';
import { roleName } from '../../official/roles';

/** The state after all events, in order. */
export function buildState(setup: GameSetup, events: readonly EngineEvent[]): GameState {
  return events.reduce(reduce, initialState(setup));
}

/** The state after each event, for replay. Index 0 is the setup state. */
export function buildTimeline(setup: GameSetup, events: readonly EngineEvent[]): GameState[] {
  const timeline = [initialState(setup)];
  for (const event of events) timeline.push(reduce(timeline[timeline.length - 1] as GameState, event));
  return timeline;
}

/** Plain-language differences between two states, used when an old event is edited (spec section 11). */
export function describeStateChanges(before: GameState, after: GameState): string[] {
  const changes: string[] = [];
  for (const playerAfter of after.players) {
    const playerBefore = before.players.find((player) => player.seat === playerAfter.seat);
    if (!playerBefore) continue;
    if (playerBefore.alive !== playerAfter.alive) {
      changes.push(`${playerAfter.name} is now ${playerAfter.alive ? 'alive' : 'dead'}.`);
    }
    if (playerBefore.characterId !== playerAfter.characterId && playerAfter.characterId) {
      changes.push(`${playerAfter.name} is now the ${roleName(playerAfter.characterId)}.`);
    }
    if (playerBefore.alignment !== playerAfter.alignment) {
      changes.push(`${playerAfter.name} is now ${playerAfter.alignment}.`);
    }
  }
  const effectLabels = (state: GameState) => new Set(state.effects.map((effect) => `${effect.label}|${effect.target}`));
  const beforeEffects = effectLabels(before);
  const afterEffects = effectLabels(after);
  for (const label of afterEffects) if (!beforeEffects.has(label)) changes.push(`New effect: ${label.split('|')[0]}.`);
  for (const label of beforeEffects) if (!afterEffects.has(label)) changes.push(`Effect gone: ${label.split('|')[0]}.`);
  if (Boolean(before.ended) !== Boolean(after.ended)) changes.push(after.ended ? 'The game now ends.' : 'The game no longer ends.');
  return changes;
}
