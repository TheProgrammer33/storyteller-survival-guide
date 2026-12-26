// Which reminder notes are due now (spec section 10): "tonight", "next dawn", "next nominations" or "when this player
// dies". A reminder stays up until the owner marks it done.
import type { GameEventRecord } from './schemas/game';
import type { Note } from './schemas/notes';
import type { GameState } from '../rules/types';

/** Where the owner is: a night step, the Dawn card, or the day page (where nominations happen). */
export type ReminderPlace = 'night' | 'dawn' | 'day';

function dayStartedSince(events: readonly GameEventRecord[], since: string): boolean {
  return events.some((event) => event.type === 'phase' && event.createdAt > since && (event.payload.phase as { kind?: string } | undefined)?.kind === 'day');
}

export function isReminderDue(note: Note, events: readonly GameEventRecord[], state: GameState, place: ReminderPlace): boolean {
  if (!note.reminderTrigger || note.reminderDone) return false;
  switch (note.reminderTrigger) {
    case 'tonight':
      return state.phase.kind === 'night';
    case 'next-dawn':
      return place === 'dawn' || (place === 'day' && dayStartedSince(events, note.createdAt));
    case 'next-nominations':
      return place === 'day' && state.phase.kind === 'day';
    case 'player-dies':
      return note.playerSeats.some((seat) => state.players.find((player) => player.seat === seat)?.alive === false);
    default:
      return false;
  }
}

/** The game's reminders that are due at this place, oldest first. */
export function dueReminders(notes: readonly Note[], events: readonly GameEventRecord[], state: GameState, place: ReminderPlace): Note[] {
  return notes.filter((note) => isReminderDue(note, events, state, place)).sort((first, second) => first.createdAt.localeCompare(second.createdAt));
}
