// Characters: the library of every official character, the owner's notes, a "want to try" list,
// and house characters (spec section 12).
import { useMemo, useState } from 'react';
import { characterUsage, saveCharacterNote } from '../../data/characterUsage';
import { repositories } from '../../data/repositories';
import type { HouseCharacter } from '../../data/schemas/content';
import { useLive } from '../../data/useLive';
import { editionLabels } from '../../official/editions';
import { jinxesFor } from '../../official/jinxes';
import { allRoles, allTeams, findRole, roleName, sortRolesByName, teamLabels } from '../../official/roles';
import type { Role, Team } from '../../official/schemas';
import { wikiUrl } from '../../official/wiki';
import { setupModifiers } from '../../rules/setup/modifiers';
import { routeHash } from '../../app/useHashRoute';
import { searchable } from '../../utils/text';
import { formatDate } from '../../utils/time';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Field } from '../../ui/components/Field';
import { ReminderText } from '../game/ReminderText';
import styles from './characters.module.css';

type Filter = '' | 'first-night' | 'other-nights' | 'setup' | 'owned' | 'want' | 'house';
type SortOrder = 'name' | 'type';

export default function CharactersTab({ detail }: { detail: string[] }) {
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState<Team | ''>('');
  const [edition, setEdition] = useState('');
  const [filter, setFilter] = useState<Filter>('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('name');
  const selectedId = detail[0] ?? null;
  const notes = useLive(() => repositories.characterNotes.list(), []) ?? [];
  const house = useLive(() => repositories.houseCharacters.list(), []) ?? [];
  const usage = useLive(() => characterUsage(), []) ?? {};
  const noteFor = (id: string) => notes.find((note) => note.characterId === id);

  const search = searchable(query);
  const roles = useMemo(() => (sortOrder === 'name' ? sortRolesByName(allRoles()) : allRoles()).filter((role) => {
    if (team && role.team !== team) return false;
    if (edition && role.edition !== edition) return false;
    if (search && !searchable(`${role.name} ${role.ability}`).includes(search)) return false;
    switch (filter) {
      case 'first-night': return Boolean(role.firstNightReminder);
      case 'other-nights': return Boolean(role.otherNightReminder);
      case 'setup': return role.setup || Boolean(setupModifiers[role.id]);
      case 'owned': return noteFor(role.id)?.owned !== false;
      case 'want': return noteFor(role.id)?.wantToTry === true;
      case 'house': return house.some((item) => item.baseId === role.id);
      default: return true;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [sortOrder, team, edition, search, filter, notes, house]);

  const open = (id: string | null) => { window.location.hash = id ? routeHash('characters', id) : routeHash('characters'); };

  const left = (
    <div className={styles.left}>
      <h1 className={styles.title}>Characters</h1>
      <div className={styles.filters}>
        <input type="search" placeholder="Search names and abilities" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search characters" />
        <select value={team} onChange={(event) => setTeam(event.target.value as Team | '')} aria-label="Type">
          <option value="">All types</option>
          {allTeams.map((value) => <option key={value} value={value}>{teamLabels[value]}</option>)}
        </select>
        <select value={edition} onChange={(event) => setEdition(event.target.value)} aria-label="Edition">
          <option value="">All editions</option>
          {Object.entries(editionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select value={filter} onChange={(event) => setFilter(event.target.value as Filter)} aria-label="Show">
          <option value="">Everything</option>
          <option value="first-night">Wakes the first night</option>
          <option value="other-nights">Wakes other nights</option>
          <option value="setup">Changes setup</option>
          <option value="owned">Owned tokens</option>
          <option value="want">Want to try</option>
          <option value="house">Has a house version</option>
        </select>
        <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)} aria-label="Sort">
          <option value="name">A to Z</option>
          <option value="type">By type</option>
        </select>
      </div>
      <p className={styles.count}>{roles.length} characters</p>
      <ul className={styles.grid} aria-label="Characters">
        {roles.map((role) => (
          <li key={role.id}>
            <button type="button" className={styles.card} aria-current={selectedId === role.id} onClick={() => open(role.id)}>
              <CharacterIcon characterId={role.id} size={40} />
              <span className={styles.cardName}>{role.name}</span>
              {noteFor(role.id)?.wantToTry && <span className={styles.star} aria-label="Want to try">★</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  const role = selectedId ? findRole(selectedId) : undefined;
  const right = role ? (
    <CharacterDetail
      role={role}
      noteText={noteFor(role.id)?.text ?? ''}
      wantToTry={noteFor(role.id)?.wantToTry ?? false}
      owned={noteFor(role.id)?.owned ?? true}
      reminders={noteFor(role.id)?.standingReminders ?? []}
      usage={usage[role.id]}
      house={house.filter((item) => item.baseId === role.id)}
      key={role.id}
    />
  ) : (
    <WantList ids={notes.filter((note) => note.wantToTry).map((note) => note.characterId)} onOpen={open} house={house} />
  );

  return <BookPages listOnLeft leftLabel="Character list" rightLabel="Character" left={left} right={right} />;
}

function WantList({ ids, onOpen, house }: { ids: string[]; onOpen(id: string): void; house: HouseCharacter[] }) {
  return (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Want to try</h2>
      {!ids.length && <p className={styles.small}>Nothing yet. Open a character and tick "Want to try".</p>}
      <ul className={styles.plain}>
        {ids.map((id) => <li key={id}><button type="button" className={styles.link} onClick={() => onOpen(id)}>{roleName(id)}</button></li>)}
      </ul>
      <h2 className={styles.heading}>House characters</h2>
      {!house.length && <p className={styles.small}>None yet. Open a character and choose "Make a house version".</p>}
      <ul className={styles.plain}>
        {house.map((item) => <li key={item.id}><button type="button" className={styles.link} onClick={() => onOpen(item.baseId)}>{item.title || item.name}</button> <span className={styles.small}>(house rule for the {roleName(item.baseId)})</span></li>)}
      </ul>
      <p className={styles.small}>Choose a character on the left to see its ability, night reminders, jinxes and your notes.</p>
    </div>
  );
}

function CharacterDetail({ role, noteText, wantToTry, owned, reminders, usage, house }: {
  role: Role; noteText: string; wantToTry: boolean; owned: boolean; reminders: string[];
  usage?: { count: number; lastUsed: string | null }; house: HouseCharacter[];
}) {
  const [text, setText] = useState(noteText);
  const [reminder, setReminder] = useState('');
  const jinxes = jinxesFor(role.id);
  const modifier = setupModifiers[role.id];
  return (
    <div className={styles.detail}>
      <div className={styles.header}>
        <CharacterIcon characterId={role.id} size={88} />
        <div>
          <h2 className={styles.name}>{role.name}</h2>
          <p className={styles.small}>{teamLabels[role.team]} · {editionLabels[role.edition] ?? role.edition} · <a href={wikiUrl(role.id)} target="_blank" rel="noreferrer noopener">Wiki page</a></p>
        </div>
      </div>
      <p className={styles.ability}>{role.ability}</p>
      {role.flavor && <p className={styles.flavor}>{role.flavor}</p>}
      {modifier && <p><strong>Setup:</strong> {modifier.note}</p>}
      {role.firstNightReminder && <p><strong>First night:</strong> <ReminderText text={role.firstNightReminder} /></p>}
      {role.otherNightReminder && <p><strong>Other nights:</strong> <ReminderText text={role.otherNightReminder} /></p>}
      {role.reminders.length > 0 && <p className={styles.small}>Reminder tokens: {role.reminders.join(', ')}</p>}
      {jinxes.length > 0 && (
        <>
          <h3>Jinxes</h3>
          <ul className={styles.plain}>
            {jinxes.map((jinx) => <li key={`${jinx.firstId}${jinx.secondId}`}><strong>{roleName(jinx.firstId === role.id ? jinx.secondId : jinx.firstId)}:</strong> {jinx.reason}</li>)}
          </ul>
        </>
      )}
      <p className={styles.small}>{usage ? `Used in ${usage.count} ${usage.count === 1 ? 'game' : 'games'}${usage.lastUsed ? `, last on ${formatDate(usage.lastUsed.slice(0, 10))}` : ''}.` : 'Not used in a recorded game yet.'}</p>
      <h3>Your notes</h3>
      <div className={styles.row}>
        <label><input type="checkbox" checked={wantToTry} onChange={(event) => void saveCharacterNote(role.id, { wantToTry: event.target.checked })} /> Want to try</label>
        <label><input type="checkbox" checked={owned} onChange={(event) => void saveCharacterNote(role.id, { owned: event.target.checked })} /> I own this token</label>
      </div>
      <textarea rows={4} value={text} aria-label={`Notes on the ${role.name}`} onChange={(event) => setText(event.target.value)} onBlur={() => { if (text !== noteText) void saveCharacterNote(role.id, { text }); }} />
      <h3>Standing reminders</h3>
      <p className={styles.small}>Shown on this character's night step every game.</p>
      <ul className={styles.plain}>
        {reminders.map((line, index) => (
          <li key={index}>{line} <Button size="small" tone="quiet" onClick={() => void saveCharacterNote(role.id, { standingReminders: reminders.filter((_, other) => other !== index) })}>Remove</Button></li>
        ))}
      </ul>
      <div className={styles.row}>
        <input type="text" value={reminder} aria-label="New standing reminder" onChange={(event) => setReminder(event.target.value)} />
        <Button size="small" disabled={!reminder.trim()} onClick={() => void saveCharacterNote(role.id, { standingReminders: [...reminders, reminder.trim()] }).then(() => setReminder(''))}>Add</Button>
      </div>
      <HouseVersions role={role} house={house} />
    </div>
  );
}

function HouseVersions({ role, house }: { role: Role; house: HouseCharacter[] }) {
  const [editing, setEditing] = useState<HouseCharacter | 'new' | null>(null);
  const [title, setTitle] = useState('');
  const [ability, setAbility] = useState('');
  const start = (item: HouseCharacter | 'new') => {
    setEditing(item);
    setTitle(item === 'new' ? `${role.name} (house rule)` : item.title);
    setAbility(item === 'new' ? role.ability : item.ability);
  };
  const save = async () => {
    if (editing === 'new') await repositories.houseCharacters.create({ baseId: role.id, name: role.name, title, ability, needsReview: [] });
    else if (editing) await repositories.houseCharacters.update(editing.id, { title, ability });
    setEditing(null);
  };
  return (
    <>
      <h3>House versions</h3>
      {house.map((item) => (
        <div key={item.id} className={styles.house}>
          <p><strong>{item.title || item.name}</strong> <span className={styles.badge}>House rule</span></p>
          <p>{item.ability}</p>
          <div className={styles.row}>
            <Button size="small" tone="quiet" onClick={() => start(item)}>Edit</Button>
            <Button size="small" tone="quiet" onClick={() => void repositories.houseCharacters.remove(item.id)}>Delete</Button>
          </div>
        </div>
      ))}
      {editing ? (
        <div className={styles.house}>
          <Field label="Name"><input type="text" value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
          <Field label="Ability text"><textarea rows={3} value={ability} onChange={(event) => setAbility(event.target.value)} /></Field>
          <div className={styles.row}>
            <Button size="small" tone="primary" onClick={() => void save()}>Save</Button>
            <Button size="small" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </div>
      ) : <Button size="small" onClick={() => start('new')}>Make a house version</Button>}
    </>
  );
}
