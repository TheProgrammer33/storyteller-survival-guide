import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findRole } from '../../../src/official/roles';
import { analyseSetup } from '../../../src/rules/setup/analysis';
import { baseCounts } from '../../../src/rules/setup/counts';
import { planHolders } from '../../../src/rules/setup/holders';
import { bluffOptions, suggestBluffs } from '../../../src/rules/setup/bluffs';
import { missingDetails } from '../../../src/rules/setup/details';

describe('setup counts', () => {
  it('matches the official table', () => {
    expect(baseCounts(5)).toEqual({ townsfolk: 3, outsider: 0, minion: 1, demon: 1 });
    expect(baseCounts(8)).toEqual({ townsfolk: 5, outsider: 1, minion: 1, demon: 1 });
    expect(baseCounts(15)).toEqual({ townsfolk: 9, outsider: 2, minion: 3, demon: 1 });
  });

  it('applies the Baron and the Godfather', () => {
    const baron = analyseSetup(['imp', 'baron', 'washerwoman', 'empath', 'chef', 'saint', 'recluse'], 7);
    expect(baron.warnings.filter((warning) => warning.kind === 'count')).toEqual([]);
    const godfather = analyseSetup(['zombuul', 'godfather', 'grandmother', 'sailor', 'chambermaid', 'exorcist', 'innkeeper'], 7);
    expect(godfather.tallies.find((tally) => tally.team === 'outsider')?.ok).toBe(true);
  });

  it('warns about wrong counts, missing partners, jinxes and no demon', () => {
    const analysis = analyseSetup(['baron', 'huntsman', 'washerwoman', 'empath', 'chef'], 5);
    const kinds = analysis.warnings.map((warning) => warning.kind);
    expect(kinds).toContain('count');
    expect(kinds).toContain('partner');
    expect(kinds).toContain('demon');
    const jinxed = analyseSetup(['spy', 'poppygrower', 'imp'], 5);
    expect(jinxed.warnings.some((warning) => warning.kind === 'jinx')).toBe(true);
  });
});

describe('holders', () => {
  it('puts the believed Townsfolk in for the Drunk', () => {
    const plan = planHolders([{ characterId: 'imp' }, { characterId: 'drunk', believes: 'investigator' }]);
    expect(plan.tokens.map((token) => token.characterId)).toEqual(['imp', 'investigator']);
  });

  it('warns when the Lunatic needs a second Demon token', () => {
    const plan = planHolders([{ characterId: 'imp' }, { characterId: 'lunatic', believes: 'imp' }]);
    expect(plan.tokens.filter((token) => token.characterId === 'imp')).toHaveLength(2);
    expect(plan.tokens.find((token) => token.standsInFor === 'lunatic')?.characterId).toBe('imp');
    expect(plan.warnings.join(' ')).toContain('second Imp token');
  });
});

describe('bluffs and details', () => {
  it('suggests good characters not in play', () => {
    const options = bluffOptions(['imp', 'washerwoman', 'soldier', 'mayor', 'virgin', 'empath'], [{ characterId: 'imp' }, { characterId: 'empath' }]);
    expect(options.map((option) => option.characterId)).toEqual(['washerwoman', 'soldier', 'mayor', 'virgin']);
    expect(suggestBluffs(options)).toHaveLength(3);
    expect(options.find((option) => option.characterId === 'soldier')?.easyToClaim).toBe(true);
  });

  it('lists missing required details', () => {
    const missing = missingDetails([{ characterId: 'imp' }, { characterId: 'fortuneteller' }], (id) => findRole(id)?.team, 8);
    expect(missing).toHaveLength(2);
  });
});

// Private starter data is never committed, so this block runs only on the owner's machine.
const starterPath = 'private/starter-data.json';
describe.skipIf(!existsSync(starterPath))('every starter set loads', () => {
  const starter = existsSync(starterPath)
    ? (JSON.parse(readFileSync(starterPath, 'utf8')) as { setups: { id: string; playerCount: number; needsReview?: boolean; characters: { id: string }[] }[] })
    : { setups: [] };
  for (const setup of starter.setups) {
    it(`${setup.id} has the right counts`, () => {
      const ids = setup.characters.map((character) => character.id);
      for (const id of ids) expect(findRole(id), id).toBeDefined();
      const analysis = analyseSetup(ids, setup.playerCount);
      const countWarnings = analysis.warnings.filter((warning) => warning.kind === 'count');
      if (!setup.needsReview) expect(countWarnings, setup.id).toEqual([]);
    });
  }
});
