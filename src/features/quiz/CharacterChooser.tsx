// Picks specific characters to be quizzed on (spec section 13, Quiz).
import { useState } from 'react';
import { allRoles, roleName } from '../../official/roles';
import { searchable } from '../../utils/text';
import styles from './quiz.module.css';

export function CharacterChooser({ picked, setPicked }: { picked: string[]; setPicked(ids: string[]): void }) {
  const [query, setQuery] = useState('');
  const search = searchable(query);
  const matches = search ? allRoles().filter((role) => searchable(role.name).includes(search)).slice(0, 8) : [];
  return (
    <div className={styles.chooser}>
      <input type="search" placeholder="Add a character" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Find a character" />
      {matches.length > 0 && (
        <ul className={styles.matches}>
          {matches.map((role) => <li key={role.id}><button type="button" onClick={() => { if (!picked.includes(role.id)) setPicked([...picked, role.id]); setQuery(''); }}>{role.name}</button></li>)}
        </ul>
      )}
      <div className={styles.chips}>
        {picked.map((id) => <button key={id} type="button" className={styles.chip} onClick={() => setPicked(picked.filter((other) => other !== id))} aria-label={`Remove ${roleName(id)}`}>{roleName(id)} ×</button>)}
      </div>
    </div>
  );
}
