// Phase arithmetic and labels such as "Night the second".
import type { Boundary, Phase } from './types';
import { ordinalWord } from '../utils/text';

export const setupPhase: Phase = { kind: 'setup', number: 0 };

/** The phase after this one: setup → night 1 → day 1 → night 2 … */
export function nextPhase(phase: Phase): Phase {
  if (phase.kind === 'setup') return { kind: 'night', number: 1 };
  if (phase.kind === 'night') return { kind: 'day', number: phase.number };
  return { kind: 'night', number: phase.number + 1 };
}

/** The boundary crossed when leaving this phase, if any. */
export function boundaryAfter(phase: Phase): Boundary | null {
  if (phase.kind === 'night') return { at: 'dawn', number: phase.number };
  if (phase.kind === 'day') return { at: 'dusk', number: phase.number };
  return null;
}

/** Orders boundaries in time: dawn N comes before dusk N, which comes before dawn N+1. */
export function boundaryOrder(boundary: Boundary): number {
  return boundary.number * 2 + (boundary.at === 'dusk' ? 1 : 0);
}

/** True once `boundary` has passed, given the phase we are now in. */
export function hasBoundaryPassed(boundary: Boundary, phase: Phase): boolean {
  const lastPassed = phase.kind === 'setup' ? -Infinity : phase.kind === 'day' ? phase.number * 2 : phase.number * 2 - 1;
  return boundaryOrder(boundary) <= lastPassed;
}

/** "Night the second", "Day the first", or "Setup". */
export function phaseTitle(phase: Phase): string {
  if (phase.kind === 'setup') return 'Setup';
  return `${phase.kind === 'night' ? 'Night' : 'Day'} the ${ordinalWord(phase.number)}`;
}

/** Short label such as "N2" or "D1", used in notes. */
export function phaseShort(phase: Phase): string {
  if (phase.kind === 'setup') return 'Setup';
  return `${phase.kind === 'night' ? 'N' : 'D'}${phase.number}`;
}

/** Dusk after the day that follows night N: when "until dusk" effects chosen tonight end. */
export function duskAfterNight(nightNumber: number): Boundary {
  return { at: 'dusk', number: nightNumber };
}

export function samePhase(first: Phase, second: Phase): boolean {
  return first.kind === second.kind && first.number === second.number;
}
