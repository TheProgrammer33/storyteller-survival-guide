import { describe, expect, it } from 'vitest';
import { normaliseCharacterId, parseScriptJson, scriptToJson } from '../../../src/data/scriptJson';

const sample = [
  { id: '_meta', name: 'Test Script', author: 'Someone', logo: 'https://example.invalid/logo.png', almanac: 'notes' },
  'washerwoman',
  { id: 'fortune_teller' },
  'Scarlet Woman',
  { id: 'imp' },
  { id: 'custom_baker', name: 'Baker', team: 'townsfolk', ability: 'Each night, learn a number.', firstNight: 20 },
];

describe('script tool JSON', () => {
  it('normalises old id spellings', () => {
    expect(normaliseCharacterId('fortune_teller')).toBe('fortuneteller');
    expect(normaliseCharacterId('Scarlet Woman')).toBe('scarletwoman');
  });

  it('keeps _meta, official characters and custom characters', () => {
    const parsed = parseScriptJson(JSON.stringify(sample));
    expect(parsed.name).toBe('Test Script');
    expect(parsed.author).toBe('Someone');
    expect(parsed.characterIds).toEqual(['washerwoman', 'fortuneteller', 'scarletwoman', 'imp', 'custom_baker']);
    expect(parsed.customCharacters).toHaveLength(1);
    expect(parsed.meta?.logo).toBe('https://example.invalid/logo.png');
  });

  it('survives import then export unchanged in meaning', () => {
    const parsed = parseScriptJson(JSON.stringify(sample));
    const again = parseScriptJson(JSON.stringify(scriptToJson(parsed)));
    expect(again).toEqual(parsed);
  });

  it('reports ids it does not know', () => {
    expect(parseScriptJson('["washerwoman","notareal"]').unknownIds).toEqual(['notareal']);
  });

  it('rejects files that are not scripts', () => {
    expect(() => parseScriptJson('{"id":"x"}')).toThrow(/not a list/);
    expect(() => parseScriptJson('nope')).toThrow(/not valid JSON/);
  });
});
