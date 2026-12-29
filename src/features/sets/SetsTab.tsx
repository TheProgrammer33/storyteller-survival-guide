// Sets: the list of character sets, with filters, and the open set's editor (spec section 7, Character sets).
import { useState } from 'react';
import { createCharacterSet } from '../../data/characterSets';
import { repositories } from '../../data/repositories';
import type { CharacterSet } from '../../data/schemas/content';
import { useLive } from '../../data/useLive';
import { routeHash } from '../../app/useHashRoute';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { SetEditor } from './SetEditor';
import { setFacts } from './setFacts';
import styles from './sets.module.css';

interface SetFilters {
  scriptId: string;
  playerCount: string;
  neverPlayed: boolean;
}

function matchingSets(sets: CharacterSet[], filters: SetFilters): CharacterSet[] {
  return sets
    .filter((set) => !filters.scriptId || set.scriptId === filters.scriptId)
    .filter((set) => !filters.playerCount || set.playerCount === Number(filters.playerCount))
    .filter((set) => !filters.neverPlayed || set.playedCount === 0)
    .sort((first, second) => (first.playerCount ?? 0) - (second.playerCount ?? 0) || first.title.localeCompare(second.title));
}

export default function SetsTab({ detail }: { detail: string[] }) {
  const sets = useLive(() => repositories.characterSets.list(), []) ?? [];
  const scripts = useLive(() => repositories.scripts.list(), []) ?? [];
  const [filters, setFilters] = useState<SetFilters>({ scriptId: '', playerCount: '', neverPlayed: false });
  const selected = sets.find((set) => set.id === detail[0]);
  const open = (id: string) => { window.location.hash = routeHash('sets', id); };
  const scriptName = (id: string) => scripts.find((script) => script.id === id)?.name ?? id;
  const shown = matchingSets(sets, filters);
  const groups = scripts.map((script) => [script, shown.filter((set) => set.scriptId === script.id)] as const).filter(([, list]) => list.length);
  const unknownScript = shown.filter((set) => !scripts.some((script) => script.id === set.scriptId));

  const addSet = async () => {
    const playerCount = filters.playerCount ? Number(filters.playerCount) : 8;
    open((await createCharacterSet(filters.scriptId || 'tb', playerCount)).id);
  };

  const left = (
    <div className={styles.left}>
      <h1 className={styles.title}>Sets</h1>
      <p className={styles.small}>Each set is a ready-made game: characters, bluffs and other details. Pick one in Setup.</p>
      <div className={styles.row}>
        <Button size="small" tone="primary" onClick={() => void addSet()}>New set</Button>
      </div>
      <div className={styles.row}>
        <select value={filters.scriptId} onChange={(event) => setFilters({ ...filters, scriptId: event.target.value })} aria-label="Filter by script">
          <option value="">All scripts</option>
          {scripts.map((script) => <option key={script.id} value={script.id}>{script.name}</option>)}
        </select>
        <input className={styles.countFilter} type="number" placeholder="Players" value={filters.playerCount} onChange={(event) => setFilters({ ...filters, playerCount: event.target.value })} aria-label="Filter by player count" />
        <label className={styles.row}><input type="checkbox" checked={filters.neverPlayed} onChange={(event) => setFilters({ ...filters, neverPlayed: event.target.checked })} /> Never played</label>
      </div>
      {groups.map(([script, list]) => <SetGroup key={script.id} label={script.name} sets={list} selectedId={selected?.id} onOpen={open} />)}
      {unknownScript.length > 0 && <SetGroup label="Other scripts" sets={unknownScript} selectedId={selected?.id} onOpen={open} />}
      {!shown.length && <p className={styles.small}>{sets.length ? 'No sets match.' : 'No sets yet. Make one with New set, or import your starter data in Settings.'}</p>}
    </div>
  );

  const right = selected ? <SetEditor key={selected.id} set={selected} scriptName={scriptName(selected.scriptId)} /> : (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Choose a set</h2>
      <p>Pick a set on the left to change its characters, bluffs and notes, or make a new one.</p>
      <p className={styles.small}>Changes save as you make them, and pass on to any game still in setup that uses the set.</p>
    </div>
  );

  return <BookPages listOnLeft leftLabel="Character sets" rightLabel="Set" left={left} right={right} />;
}

function SetGroup({ label, sets, selectedId, onOpen }: { label: string; sets: CharacterSet[]; selectedId: string | undefined; onOpen(id: string): void }) {
  return (
    <section>
      <h2 className={styles.groupTitle}>{label}</h2>
      <ul className={styles.library}>
        {sets.map((set) => (
          <li key={set.id}>
            <button type="button" className={styles.libraryItem} aria-current={selectedId === set.id} onClick={() => onOpen(set.id)}>
              <span>{set.title}</span>
              <span className={styles.small}>{setFacts(set)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
