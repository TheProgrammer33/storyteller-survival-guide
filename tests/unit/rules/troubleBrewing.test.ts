// Trouble Brewing rules from spec section 11.
import { describe, expect, it } from 'vitest';
import { guideStep } from '../../../src/rules/night/guide';
import { pendingPrompts } from '../../../src/rules/reactions/prompts';
import { checkDeath } from '../../../src/rules/status/protection';
import { nominationFindings } from '../../../src/rules/day/nominationChecks';
import { countEvilPairs } from '../../../src/rules/characters/tb/chef';
import { TestGame } from './fixtures';

const seats = [
  { name: 'Ann', characterId: 'monk' },
  { name: 'Ben', characterId: 'scarletwoman' },
  { name: 'Cat', characterId: 'soldier' },
  { name: 'Dan', characterId: 'imp' },
  { name: 'Eve', characterId: 'mayor' },
  { name: 'Flo', characterId: 'virgin' },
  { name: 'Gil', characterId: 'saint' },
  { name: 'Hal', characterId: 'chef' },
];

function nightTwo(): TestGame {
  return new TestGame('tb', seats).nextPhase().nextPhase().nextPhase();
}

describe('Trouble Brewing', () => {
  it('Monk and Soldier stop only the Demon', () => {
    const game = nightTwo().act('monk', ['Eve']);
    expect(checkDeath(game.state, 4, 'demon').dies).toBe(false);
    expect(checkDeath(game.state, 4, 'ability').dies).toBe(true);
    expect(checkDeath(game.state, 2, 'demon').dies).toBe(false);
    expect(checkDeath(game.state, 2, 'execution').dies).toBe(true);
  });

  it('an Imp that kills itself passes to a living Minion', () => {
    const game = nightTwo().act('imp', ['Dan']);
    const finding = guideStep(game.state, game.step('imp')).findings[0];
    game.apply(...(finding?.actions[0]?.events ?? []));
    const titles = pendingPrompts(game.state).map((prompt) => prompt.title);
    expect(titles).toContain('The Imp killed itself');
  });

  it('a Minion who becomes the Imp at night is not woken to kill again that night', () => {
    const game = nightTwo().act('imp', ['Dan']);
    const finding = guideStep(game.state, game.step('imp')).findings[0];
    game.apply(...(finding?.actions[0]?.events ?? []));
    const starPass = pendingPrompts(game.state).find((prompt) => prompt.title === 'The Imp killed itself');
    game.apply(...(starPass?.actions.find((action) => action.label === 'Ben becomes the Imp')?.events ?? []));
    expect(game.state.players[1]?.characterId).toBe('imp');
    expect(game.step('imp', 'Ben').wakes).toBe(false);
  });

  it('Scarlet Woman becomes the Demon with 5 or more alive', () => {
    const game = nightTwo().apply({ type: 'death', seat: 3, cause: 'execution' });
    const prompt = pendingPrompts(game.state).find((entry) => entry.key.startsWith('scarletwoman'));
    expect(prompt?.text).toContain('becomes the Imp');
    game.apply(...(prompt?.actions[0]?.events ?? []));
    expect(game.state.players[1]?.characterId).toBe('imp');
  });

  it('Scarlet Woman does not take over with fewer than 5 alive', () => {
    const game = nightTwo();
    for (const seat of [0, 2, 4, 6]) game.apply({ type: 'death', seat, cause: 'storyteller' });
    game.apply({ type: 'death', seat: 3, cause: 'execution' });
    const prompt = pendingPrompts(game.state).find((entry) => entry.key.startsWith('scarletwoman'));
    expect(prompt?.text).toContain('does not take over');
  });

  it('Mayor lets the owner redirect a night death', () => {
    const game = nightTwo();
    const check = checkDeath(game.state, 4, 'demon');
    expect(check.storytellerChoices[0]?.reason).toContain('another player dies instead');
  });

  it('Virgin executes only a Townsfolk nominator, only on the first nomination', () => {
    const game = nightTwo().nextPhase();
    const townsfolk = nominationFindings(game.state, 2, 0, 5);
    expect(townsfolk[0]?.headline).toContain('executed immediately');
    const minion = nominationFindings(game.state, 2, 1, 5);
    expect(minion[0]?.headline).toContain('nothing happens');
    game.apply({ type: 'ability-used', seat: 5, used: true });
    expect(nominationFindings(game.state, 2, 0, 5).find((finding) => finding.key === 'virgin')).toBeUndefined();
  });

  it('executed Saint means good loses', () => {
    const game = nightTwo().nextPhase().apply({ type: 'death', seat: 6, cause: 'execution' });
    const prompt = pendingPrompts(game.state).find((entry) => entry.key.startsWith('saint'));
    expect(prompt?.text).toContain('Good loses');
  });

  it('Chef counts evil pairs', () => {
    const game = new TestGame('tb', seats);
    expect(countEvilPairs(game.state)).toBe(0);
    const adjacent = new TestGame('tb', [...seats.slice(0, 2), { name: 'Cat', characterId: 'imp' }, ...seats.slice(3, 4).map(() => ({ name: 'Dan', characterId: 'soldier' })), ...seats.slice(4)]);
    expect(countEvilPairs(adjacent.state)).toBe(1);
  });

  it('information characters show the true answer and when it may differ', () => {
    const game = new TestGame('tb', seats).nextPhase();
    const guide = guideStep(game.state, game.step('chef'));
    expect(guide.info?.trueAnswer).toBe('0');
    expect(guide.info?.falseAllowed).toBe(false);
  });
});
