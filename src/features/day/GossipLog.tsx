// Gossip log: a statement for any player in seconds: select a seat, type, Enter (spec section 9).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import type { GameState } from '../../rules/types';
import styles from './day.module.css';

export function GossipLog({ gameId, nightId, state, day, seat, clearSeat }: { gameId: string; nightId: string; state: GameState; day: number; seat: number | null; clearSeat(): void }) {
  const [text, setText] = useState('');
  const notes = useLive(async () => (await repositories.notes.where('gameId', gameId)).filter((note) => note.type === 'gossip'), [gameId]) ?? [];
  const byDay = new Map<number | null, typeof notes>();
  for (const note of notes) byDay.set(note.gossipDay, [...(byDay.get(note.gossipDay) ?? []), note]);
  const speaker = state.players.find((player) => player.seat === seat);

  const save = async () => {
    if (!text.trim() || !speaker) return;
    await repositories.notes.create({
      gameId, nightId, phaseLabel: `D${day}`, text: text.trim(), type: 'gossip', playerSeats: [speaker.seat], playerNames: [speaker.name],
      reminderTrigger: null, reminderDone: false, gossipDay: day, gossipTruth: 'unknown', favorite: false, imported: false,
    });
    setText('');
    clearSeat();
  };

  return (
    <section className={styles.panel} aria-label="Gossip log">
      <h3>Gossip log</h3>
      <div className={styles.row}>
        <span>{speaker ? <strong>{speaker.name}:</strong> : 'Select a seat in the circle, then type.'}</span>
        <input
          type="text"
          value={text}
          placeholder="What they said"
          aria-label="Gossip statement"
          disabled={!speaker}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void save(); } }}
          style={{ flex: 1 }}
        />
      </div>
      {[...byDay.entries()].sort((first, second) => (second[0] ?? 0) - (first[0] ?? 0)).map(([gossipDay, entries]) => (
        <div key={gossipDay ?? 'none'}>
          <p className={styles.small}>{gossipDay === null ? 'Day not recorded' : `Day ${gossipDay}`}</p>
          <ul className={styles.gossipList}>
            {entries.map((note) => (
              <li key={note.id}>
                <span><strong>{note.playerNames[0] ?? '?'}:</strong> {note.text}</span>
                <select aria-label="True or false" value={note.gossipTruth ?? 'unknown'} onChange={(event) => void repositories.notes.update(note.id, { gossipTruth: event.target.value as 'true' | 'false' | 'unknown' })}>
                  <option value="unknown">Not marked</option>
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
