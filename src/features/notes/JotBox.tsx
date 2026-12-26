// Jot it down: type, press Enter, done. Saves the time, phase and game by itself (spec section 10).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import { noteTypes, reminderTriggers, type NoteType } from '../../data/schemas/notes';
import { phaseShort } from '../../rules/phase';
import { useAnnounce } from '../../app/announce';
import { useGame } from '../game/GameContext';
import styles from './JotBox.module.css';

const typeLabels: Record<NoteType, string> = { moment: 'Moment', claim: 'Claim', gossip: 'Gossip', ruling: 'Ruling', reminder: 'Reminder', other: 'Other' };
const triggerLabels: Record<(typeof reminderTriggers)[number], string> = {
  tonight: 'Tonight',
  'next-dawn': 'Next dawn',
  'next-nominations': 'Next nominations',
  'player-dies': 'When this player dies',
};

export function JotBox({ autoFocus = false, onSaved, compact = false }: { autoFocus?: boolean; onSaved?(): void; compact?: boolean }) {
  const { bundle, state } = useGame();
  const announce = useAnnounce();
  const [text, setText] = useState('');
  const [type, setType] = useState<NoteType>('moment');
  const [seats, setSeats] = useState<number[]>([]);
  const [trigger, setTrigger] = useState<string>('');
  const [showTags, setShowTags] = useState(false);

  const save = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const players = state?.players.filter((player) => seats.includes(player.seat)) ?? [];
    await repositories.notes.create({
      gameId: bundle?.game.id ?? null,
      nightId: bundle?.game.nightId ?? null,
      phaseLabel: state ? phaseShort(state.phase) : '',
      text: trimmed,
      type: trigger ? 'reminder' : type,
      playerSeats: players.map((player) => player.seat),
      playerNames: players.map((player) => player.name),
      reminderTrigger: (trigger || null) as (typeof reminderTriggers)[number] | null,
      reminderDone: false,
      gossipDay: type === 'gossip' && state?.phase.kind === 'day' ? state.phase.number : null,
      gossipTruth: type === 'gossip' ? 'unknown' : null,
      favorite: false,
      imported: false,
    });
    setText('');
    setSeats([]);
    setTrigger('');
    setType('moment');
    announce('Noted.');
    onSaved?.();
  };

  return (
    <div className={[styles.jot, compact ? styles.compact : ''].join(' ')}>
      <div className={styles.labelRow}>
        <label htmlFor="jot-input" className={styles.label}>Jot it down</label>
        <button type="button" className={styles.tagToggle} aria-expanded={showTags} onClick={() => setShowTags((value) => !value)}>
          {showTags ? 'Hide tags' : 'Tags'}
        </button>
      </div>
      <textarea
        id="jot-input"
        className={styles.input}
        placeholder="Someone said something funny?"
        value={text}
        autoFocus={autoFocus}
        rows={compact ? 2 : 3}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void save();
          }
        }}
        aria-describedby="jot-help"
      />
      <p id="jot-help" className="visually-hidden">Press Enter to save. Shift and Enter for a new line.</p>
      {showTags && (
        <div className={styles.tags}>
          <label>
            Type{' '}
            <select value={type} onChange={(event) => setType(event.target.value as NoteType)}>
              {noteTypes.map((value) => <option key={value} value={value}>{typeLabels[value]}</option>)}
            </select>
          </label>
          <label>
            Remind me{' '}
            <select value={trigger} onChange={(event) => setTrigger(event.target.value)}>
              <option value="">No reminder</option>
              {reminderTriggers.map((value) => <option key={value} value={value}>{triggerLabels[value]}</option>)}
            </select>
          </label>
          {state && (
            <fieldset className={styles.players}>
              <legend>Players</legend>
              {state.players.map((player) => (
                <label key={player.seat} className={styles.chip}>
                  <input
                    type="checkbox"
                    checked={seats.includes(player.seat)}
                    onChange={(event) => setSeats((value) => (event.target.checked ? [...value, player.seat] : value.filter((seat) => seat !== player.seat)))}
                  />
                  {player.name}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      )}
    </div>
  );
}
