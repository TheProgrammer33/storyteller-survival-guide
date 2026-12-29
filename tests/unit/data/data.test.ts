import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDatabaseForTests } from '../../../src/data/database';
import { repositories } from '../../../src/data/repositories';
import { applyStarterImport, parseStarterFile, planStarterImport, previewStarterImport } from '../../../src/data/starterImport';
import { backupReminderDue, backupToText, createBackup, parseBackup, restoreBackup } from '../../../src/data/backup';
import { migrateRecord } from '../../../src/data/migrations';
import { readNamedList } from '../../../src/data/settingsStore';

let counter = 0;
beforeEach(() => {
  counter += 1;
  useDatabaseForTests(`test-data-${counter}-${Date.now()}`);
});

const tinyStarter = JSON.stringify({
  format: 'storyteller-site-starter',
  version: 1,
  gameNights: [{ date: '2026-01-12', games: [{ number: 1, script: 'tb', characters: [{ id: 'imp', bluffs: ['virgin', 'soldier', 'mayor'] }, { id: 'drunk', believes: 'chef' }], winner: 'good', status: 'complete', playerCount: 5, gossip: [{ day: null, statements: ['[Player] is the Po.'] }], log: ['The Imp died.'], moments: ['A great bluff.'], needsReview: ['Check the winner.'] }] }],
  setups: [{ id: 'tb-5-1', title: '5 players', script: 'tb', playerCount: 5, characters: [{ id: 'imp' }, { id: 'poisoner' }, { id: 'chef' }, { id: 'empath' }, { id: 'monk' }] }],
  scripts: [{ id: 'tb-no-butler', name: 'TB (No Butler)', basedOn: 'tb', remove: ['butler'], add: ['tinker'] }],
  readAloud: [{ id: 'r1', category: 'Before the game', title: 'Rules', text: 'It is not possible for two people to be the same character.' }],
  deathStories: [{ id: 'd1', when: 'one', text: '[dead] looks ghostly.' }],
  checklists: [{ phase: 'night', items: ['Lights down'] }],
  punishments: [{ level: 'standard', text: 'No voting for the day' }],
  zenomancer: { intro: 'Hush.', goals: [{ when: 'Anytime', text: 'Find the duck', tags: [] }] },
  standingReminders: [{ character: 'tealady', text: 'Check her neighbors.' }],
  wantedCharacters: ['atheist', 'tealady'],
});

describe('starter import', () => {
  it('previews, imports, and imports again without duplicates', async () => {
    const plan = planStarterImport(parseStarterFile(tinyStarter));
    const preview = await previewStarterImport(plan);
    expect(preview.some((row) => row.label === 'Games' || row.label === 'Game nights')).toBe(false);
    expect(plan.skippedGames).toBe(1);
    const first = await applyStarterImport(plan);
    expect(first.added).toBeGreaterThan(5);
    const counts = async () => ({
      games: (await repositories.games.list()).length,
      notes: (await repositories.notes.list()).length,
      sets: (await repositories.characterSets.list()).length,
      scripts: (await repositories.scripts.list()).length,
      penalties: (await readNamedList('penalties')).length,
    });
    const before = await counts();
    const second = await applyStarterImport(planStarterImport(parseStarterFile(tinyStarter)));
    expect(second.added).toBe(0);
    expect(await counts()).toEqual(before);
    expect(before.scripts).toBe(4);
    expect(before.games).toBe(0);
    expect(before.notes).toBe(0);
    expect(await repositories.gameNights.list()).toHaveLength(0);
    const script = (await repositories.scripts.list()).find((record) => record.name === 'TB (No Butler)');
    expect(script?.characterIds).toContain('tinker');
    expect(script?.characterIds).not.toContain('butler');
    const notes = await repositories.characterNotes.list();
    expect(notes.find((note) => note.characterId === 'tealady')).toMatchObject({ wantToTry: true, standingReminders: ['Check her neighbors.'] });
  });

  it('keeps [Player] as written', async () => {
    const withName = JSON.stringify({ ...JSON.parse(tinyStarter), readAloud: [{ id: 'r2', category: 'Teaching', title: 'Names', text: 'Ask [Player] first.' }] });
    await applyStarterImport(planStarterImport(parseStarterFile(withName)));
    const text = (await repositories.readAloud.list()).find((record) => record.title === 'Names');
    expect(text?.text).toBe('Ask [Player] first.');
  });

  it('never imports past games, even from an older file that has them', async () => {
    const plan = planStarterImport(parseStarterFile(tinyStarter));
    expect(plan.groups.map((group) => group.table)).not.toContain('games');
    expect(plan.groups.map((group) => group.table)).not.toContain('gameNights');
    await applyStarterImport(plan);
    expect(await repositories.games.list()).toHaveLength(0);
    expect(await repositories.gameNights.list()).toHaveLength(0);
  });

  it('rejects files that are not starter data', () => {
    expect(() => parseStarterFile('{"format":"other"}')).toThrow(/not a starter-data file/);
    expect(() => parseStarterFile('nope')).toThrow(/not valid JSON/);
  });
});

describe.skipIf(!existsSync('private/starter-data.json'))('real starter data', () => {
  it('imports twice without duplicates', async () => {
    const text = readFileSync('private/starter-data.json', 'utf8');
    const plan = planStarterImport(parseStarterFile(text));
    expect(plan.file.gameNights).toHaveLength(0);
    expect(plan.skippedGames).toBe(0);
    expect(plan.groups.find((group) => group.table === 'characterSets')?.records).toHaveLength(14);
    await applyStarterImport(plan);
    const second = await applyStarterImport(planStarterImport(parseStarterFile(text)));
    expect(second.added).toBe(0);
  });
});

describe('backup', () => {
  it('round-trips through text and restores by replace and merge', async () => {
    const note = await repositories.notes.create({ gameId: null, nightId: null, phaseLabel: '', text: 'Keep me', type: 'moment', playerSeats: [], playerNames: [], reminderTrigger: null, reminderDone: false, gossipDay: null, gossipTruth: null, favorite: false, imported: false });
    const backup = parseBackup(backupToText(await createBackup()));
    await repositories.notes.purge(note.id);
    await repositories.notes.create({ gameId: null, nightId: null, phaseLabel: '', text: 'Newer', type: 'moment', playerSeats: [], playerNames: [], reminderTrigger: null, reminderDone: false, gossipDay: null, gossipTruth: null, favorite: false, imported: false });
    const merged = await restoreBackup(backup, 'merge');
    expect((await repositories.notes.list()).map((record) => record.text).sort()).toEqual(['Keep me', 'Newer']);
    expect(merged.before.tables.notes).toHaveLength(1);
    await restoreBackup(backup, 'replace');
    expect((await repositories.notes.list()).map((record) => record.text)).toEqual(['Keep me']);
  });

  it('reminds after 30 days only if data changed', () => {
    const now = new Date('2026-12-25T12:00:00Z');
    expect(backupReminderDue('2026-11-01T00:00:00Z', '2026-12-01T00:00:00Z', now)).toBe(true);
    expect(backupReminderDue('2026-11-01T00:00:00Z', '2026-10-01T00:00:00Z', now)).toBe(false);
    expect(backupReminderDue('2026-12-20T00:00:00Z', '2026-12-21T00:00:00Z', now)).toBe(false);
    expect(backupReminderDue(null, null, now)).toBe(false);
  });

  it('refuses records from a newer version', () => {
    expect(() => migrateRecord({ id: 'x', schemaVersion: 99 }, 'notes')).toThrow(/newer version/);
    expect(migrateRecord({ id: 'x', schemaVersion: 2 }, 'notes')).toEqual({ id: 'x', schemaVersion: 2 });
  });

  it('gives version-1 character sets empty setup numbers, and leaves other records alone', () => {
    expect(migrateRecord({ id: 's', schemaVersion: 1 }, 'characterSets')).toEqual({ id: 's', schemaVersion: 2, setupNumbers: {} });
    expect(migrateRecord({ id: 's', schemaVersion: 1, setupNumbers: { xaan: 3 } }, 'characterSets')).toEqual({ id: 's', schemaVersion: 2, setupNumbers: { xaan: 3 } });
    expect(migrateRecord({ id: 'n', schemaVersion: 1 }, 'notes')).toEqual({ id: 'n', schemaVersion: 2 });
  });
});
