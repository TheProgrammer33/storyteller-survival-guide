// Reminder notes that are due now, shown above the night steps or the day page until marked done (spec section 10).
import { dueReminders, type ReminderPlace } from '../../data/reminders';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import { Button } from '../../ui/components/Button';
import { useGame } from './GameContext';
import styles from './game.module.css';

export function DueReminders({ place }: { place: ReminderPlace }) {
  const { state, bundle } = useGame();
  const gameId = bundle?.game.id ?? '';
  const notes = useLive(() => (gameId ? repositories.notes.where('gameId', gameId) : Promise.resolve([])), [gameId]);
  if (!state || !bundle || !notes) return null;
  const due = dueReminders(notes, bundle.events, state, place);
  if (!due.length) return null;
  return (
    <ul className={styles.reminders} aria-label="Your reminders">
      {due.map((note) => (
        <li key={note.id}>
          <span><strong>Reminder:</strong> {note.text}{note.playerNames.length ? ` (${note.playerNames.join(', ')})` : ''}</span>
          <Button size="small" tone="quiet" onClick={() => void repositories.notes.update(note.id, { reminderDone: true })}>Done</Button>
        </li>
      ))}
    </ul>
  );
}
