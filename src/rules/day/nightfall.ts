// Nightfall: what changed today, and the event that starts the night (spec section 9).
import { roleName } from '../../official/roles';
import type { EngineEvent } from '../events';
import { boundaryOrder } from '../phase';
import { nameAt } from '../status/players';
import { deathsDuring, nominationsOn } from '../status/timeline';
import type { GameState } from '../types';

/** Plain-language list of today's changes. */
export function todaysChanges(state: GameState, day: number): string[] {
  const lines: string[] = [];
  for (const death of deathsDuring(state, 'day', day)) {
    lines.push(`${nameAt(state, death.seat)} died${death.cause === 'execution' ? ' by execution' : death.sourceCharacterId ? ` (${roleName(death.sourceCharacterId)})` : ''}.`);
  }
  const nominations = nominationsOn(state, day);
  if (nominations.length) lines.push(`${nominations.length} nomination${nominations.length === 1 ? '' : 's'} today.`);
  const execution = state.executions[day];
  if (!execution || execution.seat === null) lines.push('Nobody was executed.');
  else if (!execution.died) lines.push(`${nameAt(state, execution.seat)} was executed but did not die.`);
  const ending = state.effects.filter((effect) => effect.endsAt && boundaryOrder(effect.endsAt) <= day * 2 + 1);
  for (const effect of ending) lines.push(`Ends at dusk: ${effect.label} on ${nameAt(state, effect.target)}.`);
  return lines;
}

/** Starting the night clears effects that end at dusk. */
export function startNightEvents(day: number): EngineEvent[] {
  return [{ type: 'phase', phase: { kind: 'night', number: day + 1 } }];
}
