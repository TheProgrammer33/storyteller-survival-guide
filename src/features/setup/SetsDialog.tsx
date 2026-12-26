// Character sets: filter by script and player count, "never played", load, duplicate, delete (spec section 7).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import type { CharacterSet } from '../../data/schemas/content';
import { useLive } from '../../data/useLive';
import { roleName } from '../../official/roles';
import { Button } from '../../ui/components/Button';
import { Dialog } from '../../ui/components/Dialog';
import { ReviewNote } from '../../ui/components/ReviewNote';
import styles from './Setup.module.css';

async function duplicateSet(set: CharacterSet): Promise<void> {
  const { title, scriptId, playerCount, characters, demonBluffs, fabled, notes, isIdea } = set;
  await repositories.characterSets.create({ title: `${title} (copy)`, scriptId, playerCount, characters, demonBluffs, fabled, notes, isIdea, playedCount: 0, needsReview: [] });
}

export function SetsDialog({ open, onClose, onLoad }: { open: boolean; onClose(): void; onLoad(set: CharacterSet): void }) {
  const sets = useLive(() => repositories.characterSets.list(), []) ?? [];
  const scripts = useLive(() => repositories.scripts.list(), []) ?? [];
  const [scriptFilter, setScriptFilter] = useState('');
  const [countFilter, setCountFilter] = useState('');
  const [neverPlayed, setNeverPlayed] = useState(false);
  const shown = sets
    .filter((set) => !scriptFilter || set.scriptId === scriptFilter)
    .filter((set) => !countFilter || set.playerCount === Number(countFilter))
    .filter((set) => !neverPlayed || set.playedCount === 0)
    .sort((first, second) => (first.playerCount ?? 0) - (second.playerCount ?? 0) || first.title.localeCompare(second.title));
  const scriptName = (id: string) => scripts.find((script) => script.id === id)?.name ?? id;
  return (
    <Dialog open={open} onClose={onClose} title="Character sets" wide>
      <div className={styles.row}>
        <select value={scriptFilter} onChange={(event) => setScriptFilter(event.target.value)} aria-label="Filter by script">
          <option value="">All scripts</option>
          {scripts.map((script) => <option key={script.id} value={script.id}>{script.name}</option>)}
        </select>
        <input type="number" placeholder="Players" value={countFilter} onChange={(event) => setCountFilter(event.target.value)} aria-label="Filter by player count" style={{ width: 120 }} />
        <label className={styles.row}><input type="checkbox" checked={neverPlayed} onChange={(event) => setNeverPlayed(event.target.checked)} /> Never played</label>
      </div>
      <ul className={styles.seatList} style={{ marginTop: 12 }}>
        {shown.map((set) => (
          <li key={set.id} style={{ borderBottom: '1px solid var(--rule)', padding: '8px 0' }}>
            <div className={styles.row} style={{ justifyContent: 'space-between' }}>
              <strong>{set.title}</strong>
              <span className={styles.small}>{scriptName(set.scriptId)}, {set.playerCount ?? '?'} players, played {set.playedCount} {set.playedCount === 1 ? 'time' : 'times'}{set.isIdea ? ', idea' : ''}</span>
            </div>
            <p className={styles.small}>{set.characters.map((character) => roleName(character.characterId)).join(', ')}</p>
            {set.notes && <p className={styles.small}>{set.notes}</p>}
            <ReviewNote reasons={set.needsReview} />
            <div className={styles.row}>
              <Button size="small" tone="primary" onClick={() => onLoad(set)}>Load</Button>
              <Button size="small" onClick={() => void duplicateSet(set)}>Duplicate</Button>
              <Button size="small" tone="quiet" onClick={() => void repositories.characterSets.remove(set.id)}>Delete</Button>
            </div>
          </li>
        ))}
        {!shown.length && <li className={styles.small}>No sets match. Save one from step 2, or import your starter data in Settings.</li>}
      </ul>
    </Dialog>
  );
}
