// The worked example from spec section 11, played through the engine.
import { describe, expect, it } from 'vitest';
import { guideStep } from '../../../src/rules/night/guide';
import { buildNightSteps } from '../../../src/rules/night/buildSteps';
import { TestGame, workedExampleSeats } from './fixtures';

function playToPukkaNightTwo(): TestGame {
  const game = new TestGame('bmr', workedExampleSeats);
  game.nextPhase();
  game.act('pukka', ['Dot']);
  game.nextPhase().nextPhase();
  game.act('innkeeper', ['Fay', 'Ivy'], { number: game.seat('Ivy') });
  game.act('devilsadvocate', ['Cal']);
  game.act('exorcist', ['Ash']);
  return game;
}

describe('worked example: Bad Moon Rising, night 2', () => {
  it('puts the night 2 steps in official order', () => {
    const game = playToPukkaNightTwo();
    const order = buildNightSteps(game.state).map((step) => step.entryId);
    expect(order.indexOf('innkeeper')).toBeLessThan(order.indexOf('devilsadvocate'));
    expect(order.indexOf('devilsadvocate')).toBeLessThan(order.indexOf('exorcist'));
    expect(order.indexOf('exorcist')).toBeLessThan(order.indexOf('pukka'));
    expect(order[0]).toBe('dusk');
    expect(order[order.length - 1]).toBe('dawn');
  });

  it('says Dot dies now, and why the Innkeeper and Tea Lady do not protect her', () => {
    const game = playToPukkaNightTwo();
    const guide = guideStep(game.state, game.step('pukka'));
    const victim = guide.findings.find((finding) => finding.key === 'pukka:victim');
    expect(victim?.headline).toBe("Last night's target, Dot, dies now.");
    const reasons = victim?.reasons.join(' ') ?? '';
    expect(reasons).toContain('The Innkeeper (Bea) protected Fay and Ivy, not Dot.');
    expect(reasons).toContain('The Tea Lady protects nobody');
    expect(reasons).toContain("one of Ivy's alive neighbors (Jon) is evil");
    expect(reasons).toContain('Ivy is drunk or poisoned');
    expect(victim?.actions.map((action) => action.label)).toEqual(['Mark Dot dead', 'Dot survives']);
  });

  it('keeps the Pukka awake because the Exorcist chose Ash, and asks for a new target', () => {
    const game = playToPukkaNightTwo();
    const step = game.step('pukka');
    expect(step.wakes).toBe(true);
    const guide = guideStep(game.state, step);
    expect(guide.wakeLine).toBe('Wake Jon.');
    expect(guide.input?.kind).toBe('players');
  });

  it('marks Dot dead and removes her poison when the owner confirms', () => {
    const game = playToPukkaNightTwo();
    const guide = guideStep(game.state, game.step('pukka'));
    const markDead = guide.findings.find((finding) => finding.key === 'pukka:victim')?.actions[0];
    game.apply(...(markDead?.events ?? []));
    const dot = game.state.players.find((player) => player.name === 'Dot');
    expect(dot?.alive).toBe(false);
    expect(game.state.effects.some((effect) => effect.target === dot?.seat && effect.kind === 'poisoned')).toBe(false);
  });
});
