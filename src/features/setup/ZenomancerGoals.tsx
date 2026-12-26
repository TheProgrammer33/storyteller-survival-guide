// Zenomancer goal picker (spec section 15, starter data). Shown in setup when the Zenomancer is in play.
// The goals come from the starter data's named list. A goal given to a player is saved as a reminder note on that
// seat, so it shows in Notes and in the player's story. The site never decides whether a goal was achieved.
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import type { Game, Seat } from '../../data/schemas/game';
import type { ZenomancerList } from '../../data/starterImport';
import { useNamedList } from '../../data/settingsStore';
import { useLive } from '../../data/useLive';
import { Button } from '../../ui/components/Button';
import styles from './Setup.module.css';

const goalPrefix = 'Zenomancer goal: ';

export function ZenomancerGoals({ game, seats }: { game: Game; seats: Seat[] }) {
  const list = useNamedList<ZenomancerList>('zenomancer')[0];
  const given = useLive(async () => (await repositories.notes.where('gameId', game.id)).filter((note) => note.text.startsWith(goalPrefix)), [game.id]) ?? [];
  const [seatIndex, setSeatIndex] = useState<number | ''>('');
  const [goalText, setGoalText] = useState('');
  const goals = list?.goals ?? [];
  const unused = goals.filter((goal) => !given.some((note) => note.text === goalPrefix + goal.text));

  const give = async (text: string) => {
    const seat = seats.find((candidate) => candidate.index === seatIndex);
    if (!seat || !text.trim()) return;
    await repositories.notes.create({
      gameId: game.id, nightId: game.nightId, phaseLabel: 'Setup', text: goalPrefix + text.trim(), type: 'reminder',
      playerSeats: [seat.index], playerNames: [seat.name], reminderTrigger: null, reminderDone: false,
      gossipDay: null, gossipTruth: null, favorite: false, imported: false,
    });
    setGoalText('');
  };

  return (
    <div className={styles.zenomancer}>
      <h3>Zenomancer goals</h3>
      {list?.intro && <details><summary>What to tell players</summary><p className={styles.small}>{list.intro}</p></details>}
      {!goals.length && <p className={styles.small}>No goals saved yet. Import your starter data in Settings, or type a goal below.</p>}
      <div className={styles.row}>
        <label>Player{' '}
          <select value={seatIndex} onChange={(event) => setSeatIndex(event.target.value === '' ? '' : Number(event.target.value))}>
            <option value="">Choose…</option>
            {seats.map((seat) => <option key={seat.id} value={seat.index}>{seat.name}</option>)}
          </select>
        </label>
        <Button size="small" disabled={seatIndex === '' || !unused.length} onClick={() => { const goal = unused[Math.floor(Math.random() * unused.length)]; if (goal) void give(goal.text); }}>Give a random goal</Button>
      </div>
      <div className={styles.row}>
        <select value={goalText} onChange={(event) => setGoalText(event.target.value)} aria-label="Goal">
          <option value="">Pick a goal…</option>
          {unused.map((goal) => <option key={goal.text} value={goal.text}>{goal.when}{goal.tags.length ? ` (${goal.tags.join(', ')})` : ''}: {goal.text.slice(0, 90)}</option>)}
        </select>
        <Button size="small" disabled={seatIndex === '' || !goalText} onClick={() => void give(goalText)}>Give this goal</Button>
      </div>
      {given.length > 0 && (
        <ul className={styles.goalList}>
          {given.map((note) => (
            <li key={note.id}>
              <strong>{note.playerNames.join(', ')}:</strong> {note.text.slice(goalPrefix.length)}{' '}
              <Button size="small" tone="quiet" onClick={() => void repositories.notes.remove(note.id)}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.small}>Whether a goal was achieved, and what true info to give, is the Storyteller's call.</p>
    </div>
  );
}
