// General engine rules from spec section 11.
import { describe, expect, it } from 'vitest';
import { guideStep } from '../../../src/rules/night/guide';
import { buildNightSteps } from '../../../src/rules/night/buildSteps';
import { checkDeath } from '../../../src/rules/status/protection';
import { neighbors } from '../../../src/rules/status/neighbors';
import { victoryPrompts } from '../../../src/rules/victory';
import { abilityFails } from '../../../src/rules/status/impairment';
import { TestGame } from './fixtures';

const tbSeats = [
  { name: 'Ann', characterId: 'empath' },
  { name: 'Ben', characterId: 'poisoner' },
  { name: 'Cat', characterId: 'soldier' },
  { name: 'Dan', characterId: 'imp' },
  { name: 'Eve', characterId: 'monk' },
  { name: 'Flo', characterId: 'recluse' },
  { name: 'Gil', characterId: 'washerwoman' },
];

describe('general rules', () => {
  it('drunk or poisoned players still wake and may get false information', () => {
    const game = new TestGame('tb', tbSeats).nextPhase();
    game.act('poisoner', ['Ann']);
    const step = game.step('empath');
    expect(step.wakes).toBe(true);
    const guide = guideStep(game.state, step);
    expect(guide.info?.falseAllowed).toBe(true);
    expect(guide.stateLines.join(' ')).toContain('Poisoned');
  });

  it('keeps "can\'t die", "safe from the Demon" and "survives execution" separate', () => {
    const game = new TestGame('tb', tbSeats);
    game.apply(
      { type: 'phase', phase: { kind: 'night', number: 2 } },
      { type: 'effect', effect: { id: 'a', kind: 'safe-from-demon', target: 0, source: null, endsAt: null, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: 'Safe' } },
      { type: 'effect', effect: { id: 'b', kind: 'survives-execution', target: 6, source: null, endsAt: null, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: 'DA' } },
      { type: 'effect', effect: { id: 'c', kind: 'cannot-die', target: 4, source: null, endsAt: null, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: "Can't die" } },
    );
    const state = game.state;
    expect(checkDeath(state, 0, 'demon').dies).toBe(false);
    expect(checkDeath(state, 0, 'execution').dies).toBe(true);
    expect(checkDeath(state, 0, 'ability').dies).toBe(true);
    expect(checkDeath(state, 6, 'execution').dies).toBe(false);
    expect(checkDeath(state, 6, 'demon').dies).toBe(true);
    expect(checkDeath(state, 4, 'demon').dies).toBe(false);
    expect(checkDeath(state, 4, 'execution').dies).toBe(false);
    expect(checkDeath(state, 4, 'ability').dies).toBe(false);
  });

  it('skips dead players only for "alive neighbors"', () => {
    const game = new TestGame('tb', tbSeats).apply({ type: 'death', seat: 1, cause: 'storyteller' });
    expect(neighbors(game.state, 0, true).map((player) => player.name)).toEqual(['Gil', 'Cat']);
    expect(neighbors(game.state, 0, false).map((player) => player.name)).toEqual(['Gil', 'Ben']);
  });

  it('offers the owner the Recluse registration choice', () => {
    const game = new TestGame('tb', tbSeats).nextPhase();
    const guide = guideStep(game.state, game.step('washerwoman'));
    expect(guide.info?.reasons.join(' ')).toContain('Recluse');
  });

  it('prompts good to win when the Demon dies, and evil with two alive', () => {
    const game = new TestGame('tb', tbSeats).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 3, cause: 'execution' });
    expect(victoryPrompts(game.state).map((prompt) => prompt.title)).toContain('The Demon is dead');
    const evilGame = new TestGame('tb', tbSeats).nextPhase();
    for (const seat of [0, 1, 2, 4, 5]) evilGame.apply({ type: 'death', seat, cause: 'storyteller' });
    expect(victoryPrompts(evilGame.state).map((prompt) => prompt.title)).toContain('Only two players alive');
  });

  it('never ends the game by itself', () => {
    const game = new TestGame('tb', tbSeats).nextPhase().apply({ type: 'death', seat: 3, cause: 'execution' });
    expect(game.state.ended).toBeNull();
  });

  it('greys out a step whose player died, with the reason', () => {
    const game = new TestGame('tb', tbSeats).nextPhase().nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 4, cause: 'execution' });
    const monk = buildNightSteps(game.state).find((step) => step.entryId === 'monk');
    expect(monk?.greyedReason).toBe('Eve is dead.');
  });

  it('marks the Drunk as not really their character', () => {
    const game = new TestGame('tb', [...tbSeats.slice(0, 6), { name: 'Gil', characterId: 'drunk', believedId: 'washerwoman' }]).nextPhase();
    const step = game.step('washerwoman');
    expect(step.realCharacterId).toBe('drunk');
    expect(abilityFails(game.state, 6)).toBe(true);
  });
});
