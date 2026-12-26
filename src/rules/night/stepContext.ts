// Builds the context a character module sees for one step.
import type { StepContext } from '../characters/types';
import type { Choice, GameState } from '../types';
import type { NightStep } from './nightStep';
import { abilityFails } from '../status/impairment';
import { playerAt } from '../status/players';

export function buildStepContext(state: GameState, step: NightStep, draft: Choice): StepContext {
  const actor = step.seat === null ? undefined : playerAt(state, step.seat);
  const record = state.steps[step.key];
  const night = Number(/^n(\d+):/.exec(step.key)?.[1] ?? state.phase.number);
  return {
    state,
    step,
    actor,
    night,
    isFirstNight: night === 1,
    choice: Object.keys(draft).length ? draft : (record?.choice ?? {}),
    record,
    impaired: actor ? abilityFails(state, actor.seat) : false,
  };
}
