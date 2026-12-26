import { describe, expect, it } from 'vitest';
import { baseScriptCharacters } from '../../../src/official/editions';
import { checkScript } from '../../../src/rules/setup/scriptWarnings';

describe('script checks', () => {
  it.each(['tb', 'bmr', 'snv'] as const)('the %s base script has no warnings', (edition) => {
    expect(checkScript(baseScriptCharacters(edition)).warnings).toEqual([]);
  });

  it('warns about a missing Demon, partners and information', () => {
    const { warnings } = checkScript(['huntsman', 'soldier', 'mayor']);
    expect(warnings.join(' ')).toMatch(/No Demon/);
    expect(warnings.join(' ')).toMatch(/Huntsman needs the Damsel/);
    expect(warnings.join(' ')).toMatch(/No information characters/);
    expect(warnings.join(' ')).toMatch(/No source of false information/);
  });

  it('lists jinxes', () => {
    expect(checkScript(['spy', 'magician']).warnings.join(' ')).toMatch(/Jinx: /);
  });
});
