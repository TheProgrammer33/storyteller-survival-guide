// Turns a finished step into events: the step record plus the effects its ability causes.
import type { EngineEvent } from '../events';
import type { Choice, GameState } from '../types';
import { guideStep } from './guide';
import type { NightStep } from './nightStep';

/** Events for pressing Done on a step (spec section 8). `shown` is what the owner actually showed. */
export function completeStep(state: GameState, step: NightStep, choice: Choice, shown?: string): EngineEvent[] {
  const guide = guideStep(state, step, choice);
  const stepEvent: EngineEvent = {
    type: 'step',
    stepKey: step.key,
    status: 'done',
    choice,
    result: step.wakes || step.seat === null ? guide.result : `Did not wake${guide.result ? `: ${guide.result}` : ''}`,
    trueAnswer: guide.info?.trueAnswer,
    shown,
  };
  return [stepEvent, ...guide.resolveEvents];
}

/** Events for skipping a step. */
export function skipStep(step: NightStep, reason = 'Skipped'): EngineEvent[] {
  return [{ type: 'step', stepKey: step.key, status: 'skipped', choice: {}, result: reason }];
}
