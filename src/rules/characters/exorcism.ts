// Whether the Exorcist stopped a Demon from waking tonight.
import type { GameState } from '../types';
import { nameAt } from '../status/players';

/** The Exorcist's name if a working Exorcist chose this seat tonight. */
export function exorcistChose(state: GameState, demonSeat: number, night: number): string | null {
  const record = Object.values(state.steps).find(
    (step) => step.stepKey.startsWith(`n${night}:exorcist:`) && step.status === 'done' && step.choice.players?.[0] === demonSeat,
  );
  if (!record || record.result.includes('(no effect)')) return null;
  const exorcistSeat = Number(record.stepKey.split(':')[2]);
  return nameAt(state, exorcistSeat);
}
