// Scripts: the library, a builder with counts, warnings and night order, script tool JSON import/export,
// and a printable player sheet (spec section 12).
import { useMemo, useRef, useState } from 'react';
import { downloadText } from '../../data/backup';
import { ensureOfficialScripts } from '../../data/officialScripts';
import { repositories } from '../../data/repositories';
import type { Script } from '../../data/schemas/content';
import { parseScriptJson, scriptToJson } from '../../data/scriptJson';
import { useLive } from '../../data/useLive';
import { editionLabels } from '../../official/editions';
import { allRoles, characterTypes, findRole, roleName, sortIdsByName, sortRolesByName, teamLabels } from '../../official/roles';
import { orderForNight } from '../../official/nightOrder';
import type { Team } from '../../official/schemas';
import { checkScript, standardShape } from '../../rules/setup/scriptWarnings';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { searchable } from '../../utils/text';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Warnings } from '../../ui/components/Warnings';
import { PrintDialog } from './PrintSheet';
import styles from './scripts.module.css';

const builderTeams: Team[] = [...characterTypes, 'traveller', 'fabled'];

export default function ScriptsTab({ detail }: { detail: string[] }) {
  const announce = useAnnounce();
  const scripts = useLive(async () => { await ensureOfficialScripts(); return repositories.scripts.list(); }, []) ?? [];
  const fileInput = useRef<HTMLInputElement>(null);
  const selected = scripts.find((script) => script.id === detail[0]);
  const open = (id: string) => { window.location.hash = routeHash('scripts', id); };

  const importFile = async (file: File) => {
    try {
      const parsed = parseScriptJson(await file.text());
      const record = await repositories.scripts.create({
        name: parsed.name, author: parsed.author, characterIds: parsed.characterIds, source: 'import', basedOn: null,
        meta: parsed.meta, customCharacters: parsed.customCharacters, houseRuleIds: [],
        needsReview: parsed.unknownIds.length ? [`Unknown characters left out: ${parsed.unknownIds.join(', ')}`] : [],
      });
      announce(`Imported "${parsed.name}".`);
      open(record.id);
    } catch (error) {
      announce(error instanceof Error ? error.message : 'That file could not be imported.');
    }
  };

  const newScript = async () => {
    const record = await repositories.scripts.create({ name: 'New script', author: '', characterIds: [], source: 'owner', basedOn: null, meta: null, customCharacters: [], houseRuleIds: [], needsReview: [] });
    open(record.id);
  };

  const groups: [string, Script[]][] = [
    ['Main scripts', scripts.filter((script) => script.source === 'official')],
    ['Your scripts', scripts.filter((script) => script.source === 'owner')],
    ['Imported', scripts.filter((script) => script.source === 'import')],
  ];

  const left = (
    <div className={styles.left}>
      <h1 className={styles.title}>Scripts</h1>
      <div className={styles.row}>
        <Button size="small" tone="primary" onClick={() => void newScript()}>New script</Button>
        <Button size="small" onClick={() => fileInput.current?.click()}>Import script JSON</Button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file); event.target.value = ''; }} />
      </div>
      {groups.map(([label, list]) => list.length > 0 && (
        <section key={label}>
          <h2 className={styles.groupTitle}>{label}</h2>
          <ul className={styles.library}>
            {list.map((script) => (
              <li key={script.id}>
                <button type="button" className={styles.libraryItem} aria-current={selected?.id === script.id} onClick={() => open(script.id)}>
                  <span>{script.name}</span>
                  <span className={styles.small}>{script.characterIds.length} characters{script.needsReview.length ? ' · check this' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

  const right = selected ? <ScriptDetail key={selected.id} script={selected} /> : (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Choose a script</h2>
      <p>Pick a script on the left to see its characters, warnings and night order, print a player sheet, or export it for the official script tool.</p>
      <p className={styles.small}>The main scripts can't be changed. Duplicate one to make your own version.</p>
    </div>
  );

  return <BookPages listOnLeft leftLabel="Script library" rightLabel="Script" left={left} right={right} />;
}

function ScriptDetail({ script }: { script: Script }) {
  const announce = useAnnounce();
  const editable = script.source !== 'official';
  const [editing, setEditing] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(15);
  const check = useMemo(() => checkScript(script.characterIds, [5, maxPlayers]), [script.characterIds, maxPlayers]);
  const officialIds = script.characterIds.filter((id) => findRole(id));
  const firstNight = orderForNight(officialIds, true).filter((id) => findRole(id)?.firstNightReminder);
  const otherNights = orderForNight(officialIds, false).filter((id) => findRole(id)?.otherNightReminder);

  const save = (changes: Partial<Script>) => void repositories.scripts.update(script.id, changes);
  const duplicate = async () => {
    const copy = await repositories.scripts.create({
      name: `${script.name} (copy)`, author: script.author, characterIds: [...script.characterIds], source: 'owner',
      basedOn: script.source === 'official' ? script.id : script.basedOn, meta: script.meta, customCharacters: script.customCharacters, houseRuleIds: script.houseRuleIds, needsReview: [],
    });
    window.location.hash = routeHash('scripts', copy.id);
  };
  const exportJson = () => {
    downloadText(`${script.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'script'}.json`, JSON.stringify(scriptToJson(script), null, 2), 'application/json');
    announce('Script exported.');
  };
  const remove = async () => {
    await repositories.scripts.remove(script.id);
    announce(`Deleted "${script.name}". It can be restored from a backup.`);
    window.location.hash = routeHash('scripts');
  };

  return (
    <div className={styles.detail}>
      {editable ? (
        <input className={styles.nameInput} value={script.name} aria-label="Script name" onChange={(event) => save({ name: event.target.value })} />
      ) : <h2 className={styles.heading}>{script.name}</h2>}
      {editable && <label className={styles.row}>Author <input value={script.author} onChange={(event) => save({ author: event.target.value })} /></label>}
      {script.needsReview.map((reason) => <p key={reason} className={styles.review}>Check this: {reason}</p>)}
      <div className={styles.row}>
        {editable && <Button size="small" tone={editing ? 'primary' : 'normal'} onClick={() => setEditing(!editing)}>{editing ? 'Finish choosing' : 'Choose characters'}</Button>}
        <Button size="small" onClick={() => void duplicate()}>Duplicate</Button>
        <Button size="small" onClick={exportJson}>Export JSON</Button>
        <Button size="small" onClick={() => setPrinting(true)}>Print player sheet</Button>
        {editable && <Button size="small" tone="quiet" onClick={() => void remove()}>Delete</Button>}
      </div>
      <p className={styles.counts}>
        {characterTypes.map((team) => {
          const target = standardShape[team as keyof typeof standardShape];
          return <span key={team} className={check.counts[team] === target ? '' : styles.off}>{teamLabels[team]} {check.counts[team]} of {target}</span>;
        })}
        {check.counts.traveller > 0 && <span>Travellers {check.counts.traveller}</span>}
        {check.counts.fabled > 0 && <span>Fabled {check.counts.fabled}</span>}
      </p>
      <label className={styles.row}>
        Check for up to
        <select value={maxPlayers} onChange={(event) => setMaxPlayers(Number(event.target.value))}>
          {Array.from({ length: 11 }, (_, index) => index + 5).map((count) => <option key={count} value={count}>{count}</option>)}
        </select>
        players
      </label>
      <Warnings items={check.warnings} />
      {editing ? <Builder script={script} onChange={(characterIds) => save({ characterIds })} /> : (
        <>
          {characterTypes.concat(['traveller', 'fabled'] as Team[]).map((team) => {
            const ids = sortIdsByName(script.characterIds.filter((id) => findRole(id)?.team === team));
            if (!ids.length) return null;
            return (
              <section key={team}>
                <h3>{teamLabels[team]}</h3>
                <ul className={styles.characterList}>
                  {ids.map((id) => <li key={id}><CharacterIcon characterId={id} size={32} /> <strong>{roleName(id)}</strong> <span className={styles.small}>{findRole(id)?.ability}</span></li>)}
                </ul>
              </section>
            );
          })}
          {script.customCharacters.length > 0 && (
            <section>
              <h3>Custom characters</h3>
              <ul className={styles.characterList}>
                {script.customCharacters.map((character) => <li key={String(character.id)}><strong>{String(character.name ?? character.id)}</strong> <span className={styles.small}>{String(character.ability ?? '')}</span></li>)}
              </ul>
            </section>
          )}
        </>
      )}
      <div className={styles.nightOrder}>
        <section><h3>First night</h3><ol>{firstNight.map((id) => <li key={id}>{roleName(id)}</li>)}</ol></section>
        <section><h3>Other nights</h3><ol>{otherNights.map((id) => <li key={id}>{roleName(id)}</li>)}</ol></section>
      </div>
      {printing && <PrintDialog script={script} onClose={() => setPrinting(false)} />}
    </div>
  );
}

function Builder({ script, onChange }: { script: Script; onChange(ids: string[]): void }) {
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState<Team>('townsfolk');
  const [edition, setEdition] = useState('');
  const search = searchable(query);
  const roles = sortRolesByName(allRoles()).filter((role) => role.team === team && (!edition || role.edition === edition) && (!search || searchable(`${role.name} ${role.ability}`).includes(search)));
  const toggle = (id: string) => onChange(script.characterIds.includes(id) ? script.characterIds.filter((other) => other !== id) : [...script.characterIds, id]);
  return (
    <section className={styles.builder} aria-label="Choose characters">
      <div className={styles.row}>
        <div role="tablist" aria-label="Type" className={styles.typeTabs}>
          {builderTeams.map((value) => <button key={value} type="button" role="tab" aria-selected={team === value} onClick={() => setTeam(value)}>{teamLabels[value]}</button>)}
        </div>
      </div>
      <div className={styles.row}>
        <input type="search" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search characters" />
        <select value={edition} onChange={(event) => setEdition(event.target.value)} aria-label="Edition">
          <option value="">All editions</option>
          {Object.entries(editionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <ul className={styles.builderGrid}>
        {roles.map((role) => (
          <li key={role.id}>
            <label className={styles.builderItem} title={role.ability}>
              <input type="checkbox" checked={script.characterIds.includes(role.id)} onChange={() => toggle(role.id)} />
              <CharacterIcon characterId={role.id} size={28} />
              <span>{role.name}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
