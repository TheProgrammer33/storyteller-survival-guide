// Characters are listed A to Z on the Characters and Scripts tabs (spec section 12).
import { describe, expect, it } from 'vitest';
import { allRoles, compareNames, sortIdsByName, sortRolesByName } from '../../../src/official/roles';

describe('character order', () => {
  it('sorts every character A to Z by name', () => {
    const names = sortRolesByName(allRoles()).map((role) => role.name);
    const expected = [...names].sort((first, second) => first.localeCompare(second, undefined, { sensitivity: 'base' }));
    expect(names).toEqual(expected);
    expect(names.length).toBe(allRoles().length);
  });

  it('sorts character ids by their display names', () => {
    expect(sortIdsByName(['washerwoman', 'chef', 'investigator'])).toEqual(['chef', 'investigator', 'washerwoman']);
  });

  it('ignores case when comparing names', () => {
    expect(compareNames('imp', 'Imp')).toBe(0);
  });
});
