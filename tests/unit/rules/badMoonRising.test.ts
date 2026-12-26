// Bad Moon Rising rules from spec section 11.
import { describe, expect, it } from 'vitest';
import { guideStep } from '../../../src/rules/night/guide';
import { buildNightSteps } from '../../../src/rules/night/buildSteps';
import { pendingPrompts } from '../../../src/rules/reactions/prompts';
import { checkDeath } from '../../../src/rules/status/protection';
import { abilityFails } from '../../../src/rules/status/impairment';
import { TestGame, type TestSeat } from './fixtures';

const seats: TestSeat[] = [
  { name: 'Ann', characterId: 'sailor' },
  { name: 'Ben', characterId: 'exorcist' },
  { name: 'Cat', characterId: 'fool' },
  { name: 'Dan', characterId: 'pukka' },
  { name: 'Eve', characterId: 'tealady' },
  { name: 'Flo', characterId: 'goon' },
  { name: 'Gil', characterId: 'grandmother' },
  { name: 'Hal', characterId: 'assassin' },
  { name: 'Ida', characterId: 'gossip' },
];

function grandmotherSetup() {
  return [...seats.map((seat) => ({ characterId: seat.characterId })).filter((entry) => entry.characterId !== 'grandmother'), { characterId: 'grandmother', grandchildSeat: 0 }];
}

describe('Bad Moon Rising', () => {
  it('Pukka: if the Exorcist stops it waking, the earlier target still dies', () => {
    const game = new TestGame('bmr', seats).nextPhase().act('pukka', ['Ann']).nextPhase().nextPhase();
    game.act('exorcist', ['Dan']);
    const step = game.step('pukka');
    expect(step.wakes).toBe(false);
    const guide = guideStep(game.state, step);
    expect(guide.input).toBeNull();
    expect(guide.findings.find((finding) => finding.key === 'pukka:victim')).toBeDefined();
  });

  it('Pukka: a drunk Pukka poisons nobody', () => {
    const game = new TestGame('bmr', seats).nextPhase();
    game.apply({ type: 'effect', effect: { id: 'x', kind: 'drunk', target: 3, source: null, endsAt: null, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: 'Drunk' } });
    game.act('pukka', ['Ann']);
    expect(game.state.effects.some((effect) => effect.kind === 'poisoned' && effect.target === 0)).toBe(false);
  });

  it("Tea Lady: rechecks after every death because her neighbors change", () => {
    const game = new TestGame('bmr', seats).nextPhase().nextPhase();
    expect(checkDeath(game.state, 5, 'demon').dies).toBe(true);
    game.apply({ type: 'death', seat: 2, cause: 'execution' });
    const prompt = pendingPrompts(game.state).find((entry) => entry.key.startsWith('tealady'));
    expect(prompt?.text).toContain('protects nobody');
    expect(prompt?.reasons.join(' ')).toContain('Dan');
  });

  it('Innkeeper: 2 players cannot die tonight and 1 is drunk until dusk', () => {
    const game = new TestGame('bmr', [...seats.slice(0, 8), { name: 'Ida', characterId: 'innkeeper' }]).nextPhase().nextPhase().nextPhase();
    game.act('innkeeper', ['Cat', 'Gil'], { number: 6 });
    expect(checkDeath(game.state, 2, 'demon').dies).toBe(false);
    expect(checkDeath(game.state, 6, 'ability').dies).toBe(false);
    expect(abilityFails(game.state, 6)).toBe(true);
    game.nextPhase();
    expect(abilityFails(game.state, 6)).toBe(true);
    game.nextPhase();
    expect(abilityFails(game.state, 6)).toBe(false);
  });

  it('Sailor cannot die while sober; drunk Sailor can', () => {
    const game = new TestGame('bmr', seats).nextPhase();
    expect(checkDeath(game.state, 0, 'demon').dies).toBe(false);
    game.act('sailor', ['Ann'], { number: 0 });
    expect(checkDeath(game.state, 0, 'demon').dies).toBe(true);
  });

  it('Goon: the first player to choose them is drunk and the Goon takes their alignment', () => {
    const game = new TestGame('bmr', seats).nextPhase().act('sailor', ['Flo'], { number: 5 });
    game.act('pukka', ['Flo']);
    expect(game.state.players[5]?.alignment).toBe('good');
    const second = new TestGame('bmr', seats).nextPhase().act('pukka', ['Flo']);
    expect(second.state.players[5]?.alignment).toBe('evil');
    expect(abilityFails(second.state, 3)).toBe(true);
  });

  it('Fool survives their first death', () => {
    const game = new TestGame('bmr', seats).nextPhase();
    const first = checkDeath(game.state, 2, 'ability');
    expect(first.dies).toBe(false);
    game.apply({ type: 'flag', seat: 2, key: 'foolUsed', value: true });
    expect(checkDeath(game.state, 2, 'ability').dies).toBe(true);
  });

  it("Devil's Advocate and Exorcist warn on the same choice two nights running", () => {
    const game = new TestGame('bmr', [...seats.slice(0, 8), { name: 'Ida', characterId: 'devilsadvocate' }]).nextPhase();
    game.act('devilsadvocate', ['Ann']).nextPhase().nextPhase();
    const daGuide = guideStep(game.state, game.step('devilsadvocate'), { players: [0] });
    expect(daGuide.findings.some((finding) => finding.key === 'da:repeat')).toBe(true);
    game.act('exorcist', ['Ann']).nextPhase().nextPhase();
    const exGuide = guideStep(game.state, game.step('exorcist'), { players: [0] });
    expect(exGuide.findings.some((finding) => finding.key === 'exorcist:repeat')).toBe(true);
  });

  it('Gossip: a true statement kills a player of the Storyteller\'s choice', () => {
    const game = new TestGame('bmr', seats).nextPhase().nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('gossip'), { yesNo: true, players: [6] });
    expect(guide.findings[0]?.headline).toContain('Gil dies now');
  });

  it('Grandmother dies if the Demon kills the grandchild', () => {
    const game = new TestGame('bmr', seats, grandmotherSetup()).nextPhase().nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 0, cause: 'demon', sourceCharacterId: 'pukka' });
    expect(pendingPrompts(game.state).some((prompt) => prompt.key.startsWith('grandmother'))).toBe(true);
    const other = new TestGame('bmr', seats, grandmotherSetup()).nextPhase().nextPhase();
    other.apply({ type: 'death', seat: 0, cause: 'execution' });
    expect(pendingPrompts(other.state).some((prompt) => prompt.key.startsWith('grandmother'))).toBe(false);
  });

  it('Moonchild: a good target dies that night', () => {
    const game = new TestGame('bmr', [{ name: 'Mo', characterId: 'moonchild' }, ...seats.slice(1)]).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 0, cause: 'execution' }, { type: 'day-action', day: 1, kind: 'moonchild', seat: 0, choice: { players: [6] }, result: 'Gil' });
    game.nextPhase();
    const guide = guideStep(game.state, game.step('moonchild'));
    expect(guide.findings[0]?.headline).toContain('Gil dies now');
  });

  it('Godfather kills at night only if an Outsider died that day', () => {
    const godfatherSeats = [...seats.slice(0, 7), { name: 'Hal', characterId: 'godfather' }, seats[8]!];
    const game = new TestGame('bmr', godfatherSeats).nextPhase().nextPhase().nextPhase();
    expect(game.step('godfather').wakes).toBe(false);
    const withDeath = new TestGame('bmr', godfatherSeats).nextPhase().nextPhase();
    withDeath.apply({ type: 'death', seat: 5, cause: 'execution' }).nextPhase();
    expect(withDeath.step('godfather').wakes).toBe(true);
  });

  it("Assassin's kill ignores protection", () => {
    const game = new TestGame('bmr', seats).nextPhase().nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('assassin'), { players: [0] });
    expect(guide.findings[0]?.headline).toContain('Ann dies now');
  });

  it('Minstrel: a Minion executed makes everyone else drunk until dusk tomorrow', () => {
    const game = new TestGame('bmr', [...seats.slice(0, 8), { name: 'Ida', characterId: 'minstrel' }]).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 7, cause: 'execution' });
    const prompt = pendingPrompts(game.state).find((entry) => entry.key.startsWith('minstrel'));
    game.apply(...(prompt?.actions[0]?.events ?? []));
    expect(abilityFails(game.state, 0)).toBe(true);
    expect(abilityFails(game.state, 8)).toBe(false);
    game.nextPhase().nextPhase();
    expect(abilityFails(game.state, 0)).toBe(true);
    game.nextPhase();
    expect(abilityFails(game.state, 0)).toBe(false);
  });

  it('Courtier: drunk for 3 nights and 3 days', () => {
    const game = new TestGame('bmr', [...seats.slice(0, 8), { name: 'Ida', characterId: 'courtier' }]).nextPhase();
    game.act('courtier', [], { characterId: 'tealady' });
    for (let phase = 0; phase < 5; phase += 1) {
      expect(abilityFails(game.state, 4)).toBe(true);
      game.nextPhase();
    }
    expect(abilityFails(game.state, 4)).toBe(true);
    game.nextPhase();
    expect(abilityFails(game.state, 4)).toBe(false);
  });

  it('Zombuul acts only if nobody died that day, and its first death is only apparent', () => {
    const zombuulSeats = [...seats.slice(0, 3), { name: 'Dan', characterId: 'zombuul' }, ...seats.slice(4)];
    const game = new TestGame('bmr', zombuulSeats).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 2, cause: 'execution' }).nextPhase();
    expect(game.step('zombuul').wakes).toBe(false);
    const check = checkDeath(game.state, 3, 'execution');
    expect(check.dies).toBe(false);
    expect(check.protectedBy[0]?.kind).toBe('apparent-death');
  });

  it('Po: choosing nobody gives 3 choices next night', () => {
    const poSeats = [...seats.slice(0, 3), { name: 'Dan', characterId: 'po' }, ...seats.slice(4)];
    const game = new TestGame('bmr', poSeats).nextPhase().nextPhase().nextPhase();
    game.act('po', []).nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('po'));
    expect(guide.input?.kind === 'players' && guide.input.count).toBe(3);
  });

  it('Shabaloth kills 2 and may bring back a player chosen last night', () => {
    const shabSeats = [...seats.slice(0, 3), { name: 'Dan', characterId: 'shabaloth' }, ...seats.slice(4)];
    const game = new TestGame('bmr', shabSeats).nextPhase().nextPhase().nextPhase();
    game.act('shabaloth', ['Cat', 'Gil']).apply({ type: 'death', seat: 6, cause: 'demon' }).nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('shabaloth'));
    expect(guide.input?.kind === 'players' && guide.input.count).toBe(2);
    expect(guide.findings[0]?.key).toBe('shabaloth:regurgitate');
  });

  it('Mastermind: one extra day after the Demon is executed', () => {
    const game = new TestGame('bmr', [...seats.slice(0, 7), { name: 'Hal', characterId: 'mastermind' }, seats[8]!]).nextPhase().nextPhase();
    game.apply({ type: 'death', seat: 3, cause: 'execution' });
    expect(pendingPrompts(game.state).some((prompt) => prompt.key.startsWith('mastermind'))).toBe(true);
  });

  it('Lunatic: records their choices and tells the owner to show the Demon', () => {
    const game = new TestGame('bmr', [{ name: 'Lu', characterId: 'lunatic', believedId: 'pukka' }, ...seats.slice(1)]).nextPhase().nextPhase().nextPhase();
    const guide = guideStep(game.state, game.step('lunatic'), { players: [2] });
    expect(guide.findings[0]?.reasons.join(' ')).toContain('Real Demon: Dan');
    expect(guide.result).toBe('Cat');
  });

  it('Chambermaid counts players who woke for their own ability', () => {
    const game = new TestGame('bmr', [...seats.slice(0, 8), { name: 'Ida', characterId: 'chambermaid' }]).nextPhase();
    game.act('sailor', ['Ben'], { number: 1 });
    const guide = guideStep(game.state, game.step('chambermaid'), { players: [0, 1] });
    expect(guide.info?.trueAnswer).toBe('1');
  });

  it('builds a first night with Minion and Demon information for 7 or more players', () => {
    const game = new TestGame('bmr', seats).nextPhase();
    const entries = buildNightSteps(game.state).map((step) => step.entryId);
    expect(entries).toContain('minioninfo');
    expect(entries).toContain('demoninfo');
    const small = new TestGame('bmr', seats.slice(0, 6)).nextPhase();
    expect(buildNightSteps(small.state).map((step) => step.entryId)).not.toContain('minioninfo');
  });
});
