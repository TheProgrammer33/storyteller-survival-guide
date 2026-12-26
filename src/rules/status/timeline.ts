// Questions about what happened when: deaths tonight, today's execution, votes and nominations.
import type { DeathRecord, GameState, Nomination } from '../types';
import { playerAt, teamOf } from './players';

export function deathsDuring(state: GameState, kind: 'night' | 'day', number: number): DeathRecord[] {
  return state.deaths.filter((death) => death.phase.kind === kind && death.phase.number === number);
}

export function diedDuring(state: GameState, seat: number, kind: 'night' | 'day', number: number): DeathRecord | undefined {
  return deathsDuring(state, kind, number).find((death) => death.seat === seat);
}

/** The day before night N (night 1 has none). */
export function dayBeforeNight(night: number): number {
  return night - 1;
}

/** Today's execution, if any. */
export function executionOn(state: GameState, day: number): { seat: number | null; died: boolean } | undefined {
  return state.executions[day];
}

export function nominationsOn(state: GameState, day: number): Nomination[] {
  return state.nominations[day] ?? [];
}

/** True if any Demon (by real character) raised a hand on a non-exile vote today. */
export function demonVotedOn(state: GameState, day: number): boolean {
  return nominationsOn(state, day).some(
    (nomination) => !nomination.isExile && nomination.voters.some((seat) => teamOfSeat(state, seat) === 'demon'),
  );
}

/** True if any Minion nominated today. */
export function minionNominatedOn(state: GameState, day: number): boolean {
  return nominationsOn(state, day).some(
    (nomination) => !nomination.isExile && nomination.nominator !== null && teamOfSeat(state, nomination.nominator) === 'minion',
  );
}

function teamOfSeat(state: GameState, seat: number) {
  const player = playerAt(state, seat);
  return player ? teamOf(player) : undefined;
}
