// The dawn summary: who died tonight, deaths still to confirm, and the events for starting the day (spec section 8).
import { getModule } from '../characters/registry';
import type { PendingKill } from '../characters/types';
import { checkDeath } from '../status/protection';
import { nameAt } from '../status/players';
import { deathsDuring } from '../status/timeline';
import type { EngineEvent } from '../events';
import type { DeathCause, GameState } from '../types';
import { buildNightSteps } from './buildSteps';
import { buildStepContext } from './stepContext';
import { roleName } from '../../official/roles';

export interface DawnDeath {
  seat: number;
  name: string;
  confirmed: boolean;
  dies: boolean;
  reasons: string[];
  cause: DeathCause;
  /** The character whose ability chose this death, when there is one. */
  sourceCharacterId?: string;
}

/** Deaths chosen tonight that the owner has not yet marked or dismissed. */
export function unresolvedKills(state: GameState, night: number): PendingKill[] {
  const resolvedSeats = new Set([
    ...deathsDuring(state, 'night', night).map((death) => death.seat),
    ...state.survivals.filter((survival) => survival.phase.kind === 'night' && survival.phase.number === night).map((survival) => survival.seat),
  ]);
  const kills: PendingKill[] = [];
  for (const step of buildNightSteps(state, night)) {
    const record = state.steps[step.key];
    if (!record || record.status !== 'done' || !step.actingAs) continue;
    const behaviour = getModule(step.actingAs)?.night;
    if (!behaviour?.pendingKills) continue;
    const context = buildStepContext(state, step, record.choice);
    for (const kill of behaviour.pendingKills(context)) if (!resolvedSeats.has(kill.seat)) kills.push(kill);
  }
  return kills;
}

/** Everything the dawn card lists: confirmed deaths and proposed ones with reasons. */
export function dawnSummary(state: GameState, night: number): DawnDeath[] {
  const confirmed: DawnDeath[] = deathsDuring(state, 'night', night).map((death) => ({
    seat: death.seat,
    name: nameAt(state, death.seat),
    confirmed: true,
    dies: true,
    reasons: [death.sourceCharacterId ? `Killed by the ${roleName(death.sourceCharacterId)}.` : 'Marked dead tonight.'],
    cause: death.cause,
    sourceCharacterId: death.sourceCharacterId,
  }));
  const proposed = unresolvedKills(state, night).map((kill) => {
    const check = checkDeath(state, kill.seat, kill.cause, kill.ignoresProtection);
    return {
      seat: kill.seat,
      name: nameAt(state, kill.seat),
      confirmed: false,
      dies: check.dies,
      reasons: [`Chosen by the ${roleName(kill.sourceCharacterId)}.`, ...check.reasons],
      cause: kill.cause,
      sourceCharacterId: kill.sourceCharacterId,
    };
  });
  return [...confirmed, ...proposed.filter((entry) => !confirmed.some((death) => death.seat === entry.seat))];
}

/** Effects that end at dawn are cleared by the phase change itself. */
export function startDayEvents(night: number): EngineEvent[] {
  return [{ type: 'phase', phase: { kind: 'day', number: night } }];
}
