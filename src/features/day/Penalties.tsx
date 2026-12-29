// Penalties: the Hell's Librarian punishments from the starter data. Choosing one records it on the player
// and adds a reminder until it ends (spec section 9).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import type { Punishment } from '../../data/starterImport';
import { useNamedList } from '../../data/settingsStore';
import type { EngineEvent } from '../../rules/events';
import type { GameState } from '../../rules/types';
import { newId } from '../../utils/ids';
import { Button } from '../../ui/components/Button';
import styles from './day.module.css';

export function Penalties({ state, day, gameId, nightId, dispatch }: { state: GameState; day: number; gameId: string; nightId: string; dispatch(events: readonly EngineEvent[]): Promise<void> }) {
  const penalties = useNamedList<Punishment>('penalties');
  const [open, setOpen] = useState(false);
  const [seat, setSeat] = useState('');
  const [chosen, setChosen] = useState('');
  const [until, setUntil] = useState<'dusk' | 'next-dusk' | 'never'>('dusk');
  if (!state.fabled.includes('hellslibrarian') && !open) {
    return (
      <section className={styles.panel}>
        <Button size="small" tone="quiet" onClick={() => setOpen(true)}>Penalties</Button>
        <span className={styles.small}> For the Hell's Librarian: a penalty for talking when you've asked for quiet.</span>
      </section>
    );
  }
  const apply = async () => {
    const player = state.players.find((candidate) => candidate.seat === Number(seat));
    if (!player || !chosen) return;
    const endsAt = until === 'never' ? null : { at: 'dusk' as const, number: until === 'dusk' ? day : day + 1 };
    await dispatch([{ type: 'effect', effect: { id: newId(), kind: 'penalty', target: player.seat, source: null, endsAt, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: chosen } }]);
    await repositories.notes.create({
      gameId, nightId, phaseLabel: `D${day}`, text: `Penalty for ${player.name}: ${chosen}`, type: 'reminder', playerSeats: [player.seat], playerNames: [player.name],
      reminderTrigger: until === 'dusk' ? 'tonight' : 'next-nominations', reminderDone: false, gossipDay: null, gossipTruth: null, favorite: false, imported: false,
    });
    setChosen('');
    setSeat('');
  };
  return (
    <section className={styles.panel} aria-label="Penalties">
      <h3>Penalties</h3>
      <p className={styles.small}>
        For the Hell's Librarian Fabled: "Something bad might happen to whoever talks when the Storyteller has asked for
        silence." When someone talks after you've asked for quiet, give them a penalty from your list. It's noted on their
        seat, and a reminder tells you when it ends.
      </p>
      {!penalties.length && <p className={styles.small}>No penalties yet. Import your starter data in Settings to load the Hell's Librarian list.</p>}
      <div className={styles.row}>
        <select value={seat} onChange={(event) => setSeat(event.target.value)} aria-label="Player">
          <option value="">Choose a player</option>
          {state.players.map((player) => <option key={player.seat} value={player.seat}>{player.name}</option>)}
        </select>
        <select value={chosen} onChange={(event) => setChosen(event.target.value)} aria-label="Penalty">
          <option value="">Choose a penalty</option>
          {penalties.map((penalty) => <option key={penalty.text} value={penalty.text}>{penalty.text} ({penalty.level})</option>)}
        </select>
        <select value={until} onChange={(event) => setUntil(event.target.value as typeof until)} aria-label="Lasts until">
          <option value="dusk">Until tonight</option>
          <option value="next-dusk">Until tomorrow night</option>
          <option value="never">Until removed</option>
        </select>
        <Button size="small" onClick={() => void apply()} disabled={!seat || !chosen}>Give penalty</Button>
      </div>
    </section>
  );
}
