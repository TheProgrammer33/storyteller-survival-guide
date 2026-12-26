import { describe, expect, it } from 'vitest';
import { characterStats, neverUsed, overusedCharacters, playerStats, rate, scriptStats, type GameEntry } from '../../../src/rules/stats';
import { TestGame } from './fixtures';

function entry(id: string, when: string, winner: 'good' | 'evil', nominatorDies = false): GameEntry {
  const game = new TestGame('tb', [
    { name: 'Ash', characterId: 'imp' }, { name: 'Bea', characterId: 'chef' }, { name: 'Cal', characterId: 'poisoner' },
    { name: 'Dot', characterId: 'empath' }, { name: 'Eli', characterId: 'monk' },
  ]);
  game.nextPhase().nextPhase();
  game.apply({ type: 'nomination', day: 1, nominator: game.seat('Bea'), nominee: game.seat('Ash'), voters: [1, 3, 4], voteCount: 3, ghostVoters: [], isExile: false });
  if (nominatorDies) game.apply({ type: 'death', seat: game.seat('Dot'), cause: 'storyteller' });
  const final = game.state;
  return { gameId: id, scriptId: 'tb', scriptName: 'Trouble Brewing', when, winner, final, names: Object.fromEntries(final.players.map((player) => [player.seat, player.name])) };
}

describe('past game stats', () => {
  const entries = [entry('g1', '2026-12-01', 'good'), entry('g2', '2026-12-08', 'evil', true), entry('g3', '2026-12-15', 'good')];

  it('counts player games, alignments, wins, survival and nominations', () => {
    const bea = playerStats(entries).find((stats) => stats.name === 'Bea');
    expect(bea).toMatchObject({ games: 3, good: 3, evil: 0, wins: 2, survived: 3, nominations: 3 });
    const dot = playerStats(entries).find((stats) => stats.name === 'Dot');
    expect(dot?.survived).toBe(2);
  });

  it('does not show a rate for fewer than 3 games', () => {
    expect(rate(1, 2)).toBeNull();
    expect(rate(2, 3)).toBe('67% of 3');
  });

  it('counts characters, overuse and never used', () => {
    expect(characterStats(entries).find((stats) => stats.characterId === 'imp')).toMatchObject({ used: 3, wins: 1, decided: 3, lastUsed: '2026-12-15' });
    expect(overusedCharacters(entries).map((item) => item.characterId)).toContain('chef');
    expect(neverUsed(['chef', 'soldier'], entries)).toEqual(['soldier']);
  });

  it('counts script wins and length', () => {
    expect(scriptStats(entries)[0]).toMatchObject({ games: 3, goodWins: 2, evilWins: 1, averageDays: 1 });
  });
});
