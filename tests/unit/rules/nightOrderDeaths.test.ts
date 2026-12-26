// A kill chosen earlier in the night matters for later steps, before Dawn confirms it (night order).
import { describe, expect, it } from 'vitest';
import { buildNightSteps } from '../../../src/rules/night/buildSteps';
import { TestGame } from './fixtures';

const seats = [
  { name: 'Ann', characterId: 'undertaker' },
  { name: 'Ben', characterId: 'ravenkeeper' },
  { name: 'Cat', characterId: 'empath' },
  { name: 'Dan', characterId: 'imp' },
  { name: 'Eve', characterId: 'poisoner' },
  { name: 'Fin', characterId: 'monk' },
  { name: 'Gus', characterId: 'chef' },
];

function nightTwo(): TestGame {
  return new TestGame('tb', seats).nextPhase().nextPhase().nextPhase();
}

const stepFor = (game: TestGame, id: string) => buildNightSteps(game.state).find((step) => step.entryId === id);

describe('kills earlier tonight', () => {
  it('a player the Imp killed does not wake for a later step', () => {
    const game = nightTwo();
    expect(stepFor(game, 'empath')?.wakes).toBe(true);
    game.act('poisoner', ['Gus']).act('monk', ['Ann']).act('imp', ['Cat']);
    const step = stepFor(game, 'empath');
    expect(step?.wakes).toBe(false);
    expect(step?.greyedReason).toContain('chosen by the Imp');
  });

  it('a Ravenkeeper the Imp killed wakes', () => {
    const game = nightTwo();
    expect(stepFor(game, 'ravenkeeper')?.wakes).toBe(false);
    game.act('poisoner', ['Gus']).act('monk', ['Ann']).act('imp', ['Ben']);
    expect(stepFor(game, 'ravenkeeper')?.wakes).toBe(true);
  });

  it('a kill the Monk stops changes nothing', () => {
    const game = nightTwo().act('poisoner', ['Gus']).act('monk', ['Ben']).act('imp', ['Ben']);
    expect(stepFor(game, 'ravenkeeper')?.wakes).toBe(false);
  });
});
