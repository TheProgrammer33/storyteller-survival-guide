import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findPrivateLeaks, fingerprintsFrom } from '../../../src/privacy/privateCheck';

const starter = {
  readAloud: [{ title: 'Welcome', text: 'Tonight the village of Ravenswood Bluff gathers by the old well, where the lanterns burn low and strange.' }],
  short: 'Too short to count',
};

describe('private content check', () => {
  const prints = fingerprintsFrom(starter);

  it('takes fingerprints only from long strings', () => {
    expect(prints).toHaveLength(1);
  });

  it('finds private text even with different spacing and case', () => {
    const files = [{ path: 'src/content/readAloud.ts', text: 'export const x = `TONIGHT the village of Ravenswood Bluff gathers by the old   well, where the lanterns burn low and strange.`;' }];
    expect(findPrivateLeaks(files, prints)).toHaveLength(1);
  });

  it('flags anything inside the private folder and private sound names', () => {
    const leaks = findPrivateLeaks([{ path: 'private/starter-data.json', text: '' }, { path: 'public/sounds/my-night-loop.mp3', text: '' }], prints, ['my-night-loop.mp3']);
    expect(leaks.map((leak) => leak.path)).toEqual(['private/starter-data.json', 'public/sounds/my-night-loop.mp3']);
  });

  it('passes clean files', () => {
    expect(findPrivateLeaks([{ path: 'src/a.ts', text: 'nothing private here' }], prints)).toEqual([]);
  });

  it('keeps private/ out of git', () => {
    const ignored = execFileSync('git', ['check-ignore', 'private/starter-data.json'], { encoding: 'utf8' }).trim();
    expect(ignored).toBe('private/starter-data.json');
    const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'private'], { encoding: 'utf8' }).trim();
    expect(tracked).toBe('');
  });

  it.runIf(existsSync('private/starter-data.json'))('finds no starter text in the source', () => {
    const real = fingerprintsFrom(JSON.parse(readFileSync('private/starter-data.json', 'utf8')));
    const files = ['src/content/readAloud.ts', 'src/data/bundledContent.ts', 'README.md'].filter(existsSync).map((path) => ({ path, text: readFileSync(path, 'utf8') }));
    expect(findPrivateLeaks(files, real)).toEqual([]);
  });
});
