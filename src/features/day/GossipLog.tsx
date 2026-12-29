// Gossip log: a player's public statement in seconds: choose who said it, type, Enter (spec section 9).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import type { GameState } from '../../rules/types';
import styles from './day.module.css';

export function GossipLog({ gameId, nightId, state, day }: { gameId: string; nightId: string; state: GameState; day: number }) {
  const [text, setText] = useState('');
  const [seat, setSeat] = useState('');
  const notes = useLive(async () => (await repositories.notes.where('gameId', gameId)).filter((note) => note.type === 'gossip'), [gameId]) ?? [];
  const byDay = new Map<number | null, typeof notes>();
  for (const note of notes) byDay.set(note.gossipDay, [...(byDay.get(note.gossipDay) ?? []), note]);
  const speaker = state.players.find((player) => String(player.seat) === seat);

  const save = async () => {
    if (!text.trim() || !speaker) return;
    await repositories.notes.create({
      gameId, nightId, phaseLabel: `D${day}`, text: text.trim(), type: 'gossip', playerSeats: [speaker.seat], playerNames: [speaker.name],
      reminderTrigger: null, reminderDone: false, gossipDay: day, gossipTruth: 'unknown', favorite: false, imported: false,
    });
    setText('');
    setSeat('');
  };

  return (
    <section className={styles.panel} aria-label="Gossip log">
      <h3>Gossip log</h3>
      <p className={styles.small}>
        A record of public statements, such as a player claiming to be the Gossip. Players often bluff it, so log anyone's
        claim here. Mark each one true or false once you know. If the real Gossip is in play, their night step asks whether
        today's statement was true.
      </p>
      <div className={styles.row}>
        <select value={seat} onChange={(event) => setSeat(event.target.value)} aria-label="Who said it">
          <option value="">Who said it?</option>
          {state.players.map((player) => <option key={player.seat} value={player.seat}>{player.name}</option>)}
        </select>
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
