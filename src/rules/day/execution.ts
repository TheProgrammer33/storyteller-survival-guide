// What an execution would do: whether the player dies, and what follows (spec section 9: ending the day).
import { roleName } from '../../official/roles';
import type { EngineEvent } from '../events';
import { pendingPrompts } from '../reactions/prompts';
import { reduce } from '../state/reduce';
import { checkDeath, type DeathCheck } from '../status/protection';
import { isInPlay, playerAt, teamOf } from '../status/players';
import type { GameState } from '../types';

export interface ExecutionPreview {
  check: DeathCheck;
  consequences: string[];
  events: { dies: EngineEvent[]; survives: EngineEvent[] };
}

/** Previews executing a player today. */
export function previewExecution(state: GameState, day: number, seat: number): ExecutionPreview {
  const player = playerAt(state, seat);
  const check = checkDeath(state, seat, 'execution');
  const deathEvents: EngineEvent[] = [
    { type: 'execution', day, seat, died: true },
    { type: 'death', seat, cause: 'execution' },
  ];
  const surviveEvents: EngineEvent[] = [
    { type: 'execution', day, seat, died: false, reason: check.reasons.join(' ') },
    { type: 'survive', seat, reason: check.reasons.join(' ') },
  ];
  if (check.protectedBy.some((protection) => protection.kind === 'first-death')) surviveEvents.push({ type: 'flag', seat, key: 'foolUsed', value: true });
  if (check.protectedBy.some((protection) => protection.kind === 'apparent-death')) {
    surviveEvents.push({ type: 'flag', seat, key: 'zombuulUsed', value: true }, { type: 'flag', seat, key: 'apparentlyDead', value: true });
  }
  const after = deathEvents.reduce(reduce, state);
  const before = new Set(pendingPrompts(state).map((prompt) => prompt.key));
  const consequences = pendingPrompts(after).filter((prompt) => !before.has(prompt.key)).map((prompt) => `${prompt.title}: ${prompt.text}`);
  if (player && isInPlay(state, 'undertaker')) consequences.push(`The Undertaker learns ${player.characterId ? roleName(player.characterId) : 'their character'} tonight.`);
  if (player && teamOf(player) === 'outsider' && isInPlay(state, 'godfather')) consequences.push('An Outsider died today: the Godfather kills tonight.');
  if (isInPlay(state, 'zombuul')) consequences.push('Someone died today: the Zombuul does not wake tonight.');
  return { check, consequences, events: { dies: deathEvents, survives: surviveEvents } };
}

/** Events for a day with no execution. */
export function noExecutionEvents(day: number): EngineEvent[] {
  return [{ type: 'execution', day, seat: null, died: false }];
}
