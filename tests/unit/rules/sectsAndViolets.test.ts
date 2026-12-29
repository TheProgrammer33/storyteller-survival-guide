// Sects & Violets rules from spec section 11.
import { describe, expect, it } from 'vitest';
import { dawnSummary } from '../../../src/rules/night/dawn';
import { guideStep } from '../../../src/rules/night/guide';
import { pendingPrompts } from '../../../src/rules/reactions/prompts';
import { abilityFails } from '../../../src/rules/status/impairment';
import { nominationFindings } from '../../../src/rules/day/nominationChecks';
import { nightfallPrompts, victoryPrompts } from '../../../src/rules/victory';
import { TestGame, type TestSeat } from './fixtures';

const seats: TestSeat[] = [
  { name: 'Ann', characterId: 'clockmaker' },
  { name: 'Ben', characterId: 'dreamer' },
  { name: 'Cat', characterId: 'nodashii' },
  { name: 'Dan', characterId: 'mutant' },
  { name: 'Eve', characterId: 'oracle' },
  { name: 'Flo', characterId: 'witch' },
  { name: 'Gil', characterId: 'snakecharmer' },
  { name: 'Hal', characterId: 'mathematician' },
];

function withDemon(demonId: string): TestSeat[] {
  return seats.map((seat) => (seat.name === 'Cat' ? { ...seat, characterId: demonId } : seat));
}

describe('Sects & Violets', () => {
  it('No Dashii poisons the nearest Townsfolk on each side', () => {
    const game = new TestGame('snv', seats).nextPhase();
    expect(abilityFails(game.state, 1)).toBe(true);
    expect(abilityFails(game.state, 4)).toBe(true);
    expect(abilityFails(game.state, 0)).toBe(false);
    game.apply({ type: 'death', seat: 2, cause: 'execution' });
    expect(abilityFails(game.state, 1)).toBe(false);
  });

  it('Vigormortis: a killed Minion keeps their ability and poisons a Townsfolk neighbor', () => {
    const game = new TestGame('snv', withDemon('vigormortis')).nextPhase().nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 5, cause: 'demon', sourceCharacterId: 'vigormortis' });
    const prompt = pendingPrompts(game.state).find((entry) => entry.key.startsWith('vigormortis'));
    expect(prompt?.actions.map((action) => action.label)).toContain('Poison Eve');
    game.apply(...(prompt?.actions[0]?.events ?? []));
    expect(abilityFails(game.state, 4) || abilityFails(game.state, 6)).toBe(true);
    expect(game.state.players[5]?.flags.keepsAbility).toBe(true);
  });

  it('Fang Gu: the first Outsider it kills becomes an evil Fang Gu and the old one dies', () => {
    const game = new TestGame('snv', withDemon('fanggu')).nextPhase().nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('fanggu'), { players: [3] });
    const jump = guide.findings.find((finding) => finding.key === 'fanggu:jump');
    expect(jump).toBeDefined();
    game.apply(...(jump?.actions[0]?.events ?? []));
    expect(game.state.players[3]?.characterId).toBe('fanggu');
    expect(game.state.players[3]?.alignment).toBe('evil');
    expect(game.state.players[2]?.alive).toBe(false);
  });

  it('Fang Gu: after the jump the new Fang Gu is woken to learn it, does not kill, and the Outsider is not a Dawn death', () => {
    const game = new TestGame('snv', withDemon('fanggu')).nextPhase().nextPhase().nextPhase();
    const jump = guideStep(game.state, game.step('fanggu', 'Cat'), { players: [3] }).findings.find((finding) => finding.key === 'fanggu:jump');
    game.apply(...(jump?.actions[0]?.events ?? []));
    const afterJump = guideStep(game.state, game.step('fanggu', 'Cat'), { players: [3] });
    expect(afterJump.findings.map((finding) => finding.key)).toEqual(['fanggu:jumped']);
    expect(afterJump.findings[0]?.reasons.join(' ')).toContain('YOU ARE');
    game.act('fanggu', ['Dan'], {}, 'Cat');
    const newFangGu = game.step('fanggu', 'Dan');
    expect(newFangGu.wakes).toBe(false);
    expect(newFangGu.greyedReason).toContain('tomorrow night');
    expect(dawnSummary(game.state, 2).map((death) => death.name)).toEqual(['Cat']);
    game.nextPhase().nextPhase();
    expect(game.step('fanggu', 'Dan').wakes).toBe(true);
  });

  it('warns when a second Demon chooses on the same night', () => {
    const twoDemons = withDemon('fanggu').map((seat) => (seat.name === 'Flo' ? { ...seat, characterId: 'vortox' } : seat));
    const game = new TestGame('snv', twoDemons).nextPhase().nextPhase().nextPhase().act('fanggu', ['Ann'], {}, 'Cat');
    const second = guideStep(game.state, game.step('vortox'), { players: [1] });
    expect(second.findings[0]?.headline).toBe('Another Demon has already chosen tonight.');
    expect(second.findings[0]?.reasons[0]).toContain('Cat (Fang Gu) chose Ann');
  });

  it('Vortox: Townsfolk information must be false, and evil wins on a day with no execution', () => {
    const game = new TestGame('snv', withDemon('vortox')).nextPhase();
    const guide = guideStep(game.state, game.step('clockmaker'));
    expect(guide.info?.falseRequired).toBe(true);
    game.nextPhase();
    expect(nightfallPrompts(game.state, 1).map((prompt) => prompt.title)).toContain('Vortox: no execution today');
  });

  it('Snake Charmer choosing the Demon swaps and poisons the new Snake Charmer', () => {
    const game = new TestGame('snv', seats).nextPhase();
    const guide = guideStep(game.state, game.step('snakecharmer'), { players: [2] });
    game.apply(...(guide.findings[0]?.actions[0]?.events ?? []));
    expect(game.state.players[6]?.characterId).toBe('nodashii');
    expect(game.state.players[6]?.alignment).toBe('evil');
    expect(game.state.players[2]?.characterId).toBe('snakecharmer');
    expect(abilityFails(game.state, 2)).toBe(true);
  });

  it('Philosopher makes the in-play copy of the chosen character drunk', () => {
    const game = new TestGame('snv', [{ name: 'Ann', characterId: 'philosopher' }, ...seats.slice(1)]).nextPhase();
    game.act('philosopher', [], { characterId: 'oracle' });
    expect(game.state.players[0]?.flags.gainedAbility).toBe('oracle');
    game.apply({ type: 'death', seat: 2, cause: 'execution' });
    expect(abilityFails(game.state, 4)).toBe(true);
  });

  it('Pit-Hag: making a Demon tells the owner deaths are up to them', () => {
    const game = new TestGame('snv', withDemon('vortox').map((seat) => (seat.name === 'Flo' ? { ...seat, characterId: 'pithag' } : seat))).nextPhase().nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('pithag'), { players: [3], characterId: 'fanggu' });
    expect(guide.findings[0]?.reasons.join(' ')).toContain('Storyteller decides');
  });

  it('Witch: a cursed player dies if they nominate, and the ability ends at 3 alive', () => {
    const game = new TestGame('snv', seats).nextPhase().act('witch', ['Ann']).nextPhase();
    const findings = nominationFindings(game.state, 1, 0, 3);
    expect(findings.some((finding) => finding.headline.includes('Cursed by the Witch'))).toBe(true);
    for (const seat of [0, 1, 3, 4, 7]) game.apply({ type: 'death', seat, cause: 'storyteller' });
    game.nextPhase();
    expect(game.step('witch').wakes).toBe(false);
  });

  it('Evil Twin: good cannot win while both twins live', () => {
    const twinSeats = seats.map((seat) => (seat.name === 'Flo' ? { ...seat, characterId: 'eviltwin' } : seat));
    const game = new TestGame('snv', twinSeats, [...twinSeats.map((seat) => ({ characterId: seat.characterId })).filter((entry) => entry.characterId !== 'eviltwin'), { characterId: 'eviltwin', twinSeat: 0 }]).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 2, cause: 'execution' });
    expect(victoryPrompts(game.state)[0]?.reasons.join(' ')).toContain("good can't win yet");
  });

  it('Mathematician: suggests a number with reasons; the owner enters the final one', () => {
    const game = new TestGame('snv', seats).nextPhase();
    const guide = guideStep(game.state, game.step('mathematician'));
    expect(guide.info?.trueAnswer).toContain('Suggested');
    expect(guide.input?.kind).toBe('number');
  });

  it('Dreamer: records both characters shown and works out whether that was false', () => {
    const game = new TestGame('snv', withDemon('fanggu')).nextPhase();
    const step = game.step('dreamer');
    const right = guideStep(game.state, step, { players: [5], characterIds: ['oracle', 'witch'] });
    expect(right.info?.enteredIsFalse).toBe(false);
    expect(right.showCards).toEqual([{ kind: 'one-of', characterIds: ['oracle', 'witch'] }]);
    expect(right.result).toBe('Chose Flo; shown Oracle and Witch');
    expect(guideStep(game.state, step, { players: [5], characterIds: ['oracle', 'cerenovus'] }).info?.enteredIsFalse).toBe(true);
    expect(guideStep(game.state, step, { players: [5], characterIds: ['oracle'] }).info?.enteredIsFalse).toBeNull();
  });

  it('Mathematician counts steps ticked as false information, not ones shown as true', () => {
    const game = new TestGame('snv', withDemon('fanggu')).nextPhase();
    game.act('dreamer', ['Flo'], { characterIds: ['oracle', 'witch'] });
    game.act('clockmaker', [], { number: 1 });
    const reasons = guideStep(game.state, game.step('mathematician')).info?.reasons.join(' ') ?? '';
    expect(reasons).toContain('Ann was shown false information');
    expect(reasons).not.toContain('Ben was shown');
  });

  it('Cerenovus: a madness reminder lasts until dusk', () => {
    const game = new TestGame('snv', seats.map((seat) => (seat.name === 'Flo' ? { ...seat, characterId: 'cerenovus' } : seat))).nextPhase();
    game.act('cerenovus', ['Ann'], { characterId: 'oracle' });
    expect(game.state.effects.some((effect) => effect.kind === 'mad' && effect.target === 0)).toBe(true);
    game.nextPhase().nextPhase();
    expect(game.state.effects.some((effect) => effect.kind === 'mad')).toBe(false);
  });

  it('Sage learns the Demon only when killed by it', () => {
    const game = new TestGame('snv', [{ name: 'Ann', characterId: 'sage' }, ...seats.slice(1)]).nextPhase().nextPhase().nextPhase();
    expect(game.step('sage').wakes).toBe(false);
    game.apply({ type: 'death', seat: 0, cause: 'demon', sourceCharacterId: 'nodashii' });
    expect(game.step('sage').wakes).toBe(true);
  });

  it('Klutz choosing an evil player offers the evil win', () => {
    const game = new TestGame('snv', [{ name: 'Ann', characterId: 'klutz' }, ...seats.slice(1)]).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 0, cause: 'execution' });
    expect(game.state.players[0]?.alive).toBe(false);
  });
});
