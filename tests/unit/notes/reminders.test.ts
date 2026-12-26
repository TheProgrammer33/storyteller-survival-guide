import { describe, expect, it } from 'vitest';
import { dueReminders } from '../../../src/data/reminders';
import { noteSchema, type Note } from '../../../src/data/schemas/notes';
import type { GameEventRecord } from '../../../src/data/schemas/game';
import { TestGame } from '../rules/fixtures';

const seats = [
  { name: 'Ann', characterId: 'chef' }, { name: 'Ben', characterId: 'empath' }, { name: 'Cat', characterId: 'monk' },
  { name: 'Dan', characterId: 'poisoner' }, { name: 'Eve', characterId: 'imp' },
];

function note(trigger: Note['reminderTrigger'], createdAt: string, playerSeats: number[] = []): Note {
  return noteSchema.parse({ id: `n-${trigger}`, createdAt, updatedAt: createdAt, deletedAt: null, gameId: 'g', nightId: 'n', text: String(trigger), type: 'reminder', reminderTrigger: trigger, playerSeats });
}

const dayEvent = (createdAt: string): GameEventRecord => ({ id: 'e', createdAt, updatedAt: createdAt, deletedAt: null, schemaVersion: 1, gameId: 'g', sequence: 1, type: 'phase', payload: { phase: { kind: 'day', number: 1 } } });

describe('due reminders', () => {
  const nightGame = new TestGame('tb', seats).nextPhase();
  const dayGame = new TestGame('tb', seats).nextPhase().nextPhase();
  const notes = [note('tonight', '2026-12-25T20:00:00Z'), note('next-dawn', '2026-12-25T20:00:00Z'), note('next-nominations', '2026-12-25T20:00:00Z'), note('player-dies', '2026-12-25T20:00:00Z', [1])];

  it('shows "tonight" at night and "next dawn" on the Dawn card', () => {
    expect(dueReminders(notes, [], nightGame.state, 'night').map((item) => item.text)).toEqual(['tonight']);
    expect(dueReminders(notes, [], nightGame.state, 'dawn').map((item) => item.text)).toEqual(['tonight', 'next-dawn']);
  });

  it('shows "next nominations" by day, and "next dawn" once a day has started since', () => {
    expect(dueReminders(notes, [dayEvent('2026-12-25T21:00:00Z')], dayGame.state, 'day').map((item) => item.text)).toEqual(['next-dawn', 'next-nominations']);
    expect(dueReminders(notes, [dayEvent('2026-12-25T19:00:00Z')], dayGame.state, 'day').map((item) => item.text)).toEqual(['next-nominations']);
  });

  it('shows "when this player dies" once they are dead, and never a done reminder', () => {
    const died = new TestGame('tb', seats).nextPhase().apply({ type: 'death', seat: 1, cause: 'demon' });
    expect(dueReminders(notes, [], died.state, 'night').map((item) => item.text)).toContain('player-dies');
    expect(dueReminders([{ ...notes[0]!, reminderDone: true }], [], nightGame.state, 'night')).toEqual([]);
  });
});
