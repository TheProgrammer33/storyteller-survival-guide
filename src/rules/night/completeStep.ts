// Turns a finished step into events: the step record plus the effects its ability causes.
import type { EngineEvent } from '../events';
import type { Choice, GameState } from '../types';
import { guideStep } from './guide';
import type { NightStep } from './nightStep';

/**
 * Events for pressing Done on a step (spec section 8). `falseInfo` is the owner's tick for false information; left out,
 * it is what the site worked out from the entered answer.
 */
export function completeStep(state: GameState, step: NightStep, choice: Choice, falseInfo?: boolean): EngineEvent[] {
  const guide = guideStep(state, step, choice);
  const stepEvent: EngineEvent = {
    type: 'step',
    stepKey: step.key,
    status: 'done',
    choice,
    result: step.wakes || step.seat === null ? guide.result : `Did not wake${guide.result ? `: ${guide.result}` : ''}`,
    trueAnswer: guide.info?.trueAnswer,
    falseInfo: guide.info ? (falseInfo ?? guide.info.enteredIsFalse ?? false) : undefined,
  };
  return [stepEvent, ...guide.resolveEvents];
}

/** Events for skipping a step. */
export function skipStep(step: NightStep, reason = 'Skipped'): EngineEvent[] {
  return [{ type: 'step', stepKey: step.key, status: 'skipped', choice: {}, result: reason }];
}
