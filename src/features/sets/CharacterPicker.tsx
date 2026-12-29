// Choose characters: a grid grouped by type with icon, name, and ability on hover or focus (spec section 7, Character sets).
import { useMemo, useState } from 'react';
import { allRoles, findRole, teamLabels } from '../../official/roles';
import type { CountedTeam } from '../../rules/setup/counts';
import type { SetupAnalysis } from '../../rules/setup/analysis';
import { searchable } from '../../utils/text';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Dialog } from '../../ui/components/Dialog';
import { Warnings } from '../../ui/components/Warnings';
import styles from './CharacterPicker.module.css';

const groups: CountedTeam[] = ['townsfolk', 'outsider', 'minion', 'demon'];

export interface CharacterPickerProps {
  open: boolean;
  onClose(): void;
  scriptCharacterIds: string[];
  chosen: string[];
  fabled: string[];
  analysis: SetupAnalysis;
  onChange(chosen: string[]): void;
  onFabledChange(fabled: string[]): void;
}

export function CharacterPicker({ open, onClose, scriptCharacterIds, chosen, fabled, analysis, onChange, onFabledChange }: CharacterPickerProps) {
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState<'all' | CountedTeam | 'fabled'>('all');
  const [focused, setFocused] = useState<string | null>(null);
  const search = searchable(query);
  const matches = (id: string) => {
    if (!search) return true;
    const role = findRole(id);
    return Boolean(role && (searchable(role.name).includes(search) || searchable(role.ability).includes(search)));
  };
  const fabledIds = useMemo(() => allRoles().filter((role) => role.team === 'fabled' || role.team === 'loric').map((role) => role.id), []);

  const toggle = (id: string) => onChange(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id]);
  const toggleFabled = (id: string) => onFabledChange(fabled.includes(id) ? fabled.filter((other) => other !== id) : [...fabled, id]);

  const fillRandom = (team: CountedTeam) => {
    const tally = analysis.tallies.find((entry) => entry.team === team);
    const allowed = analysis.targets.allowed[team];
    const target = allowed.find((value) => value >= (tally?.picked ?? 0)) ?? allowed[0] ?? 0;
    const missing = target - (tally?.picked ?? 0);
    if (missing <= 0) return;
    const pool = scriptCharacterIds.filter((id) => findRole(id)?.team === team && !chosen.includes(id));
    const picks: string[] = [];
    while (picks.length < missing && pool.length) {
      const index = Math.floor(Math.random() * pool.length);
      picks.push(...pool.splice(index, 1));
    }
    onChange([...chosen, ...picks]);
  };

  const focusedRole = focused ? findRole(focused) : undefined;

  return (
    <Dialog open={open} title="Choose characters" onClose={onClose} wide actions={<Button tone="primary" onClick={onClose}>Done</Button>}>
      <div className={styles.toolbar}>
        <input type="search" placeholder="Search by name or ability" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search characters" />
        <select value={teamFilter} onChange={(event) => setTeamFilter(event.target.value as typeof teamFilter)} aria-label="Filter by type">
          <option value="all">All types</option>
          {groups.map((team) => <option key={team} value={team}>{teamLabels[team]}</option>)}
          <option value="fabled">Fabled and Loric</option>
        </select>
      </div>
      <div className={styles.counts} aria-live="polite">
        {analysis.tallies.map((tally) => (
          <span key={tally.team} className={tally.ok ? styles.ok : styles.off}>
            {teamLabels[tally.team]} {tally.picked} of {tally.target}
          </span>
        ))}
      </div>
      <Warnings items={analysis.warnings.map((warning) => warning.text)} />
      <p className={styles.ability} aria-live="polite">
        {focusedRole ? <><strong>{focusedRole.name}:</strong> {focusedRole.ability}</> : 'Hover or focus a character to read its ability.'}
      </p>
      {groups.filter((team) => teamFilter === 'all' || teamFilter === team).map((team) => {
        const ids = scriptCharacterIds.filter((id) => findRole(id)?.team === team && matches(id));
        return (
          <fieldset key={team} className={styles.group}>
            <legend className={styles.legend}>
              {teamLabels[team]}
              <Button size="small" onClick={() => fillRandom(team)}>Random for the empty {teamLabels[team]} slots</Button>
            </legend>
            <div className={styles.grid}>
              {ids.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={[styles.card, chosen.includes(id) ? styles.chosen : ''].join(' ')}
                  aria-pressed={chosen.includes(id)}
                  onClick={() => toggle(id)}
                  onMouseEnter={() => setFocused(id)}
                  onFocus={() => setFocused(id)}
                  title={findRole(id)?.ability}
                >
                  <CharacterIcon characterId={id} size={40} />
                  <span>{findRole(id)?.name}</span>
                </button>
              ))}
              {!ids.length && <p className={styles.empty}>None match.</p>}
            </div>
          </fieldset>
        );
      })}
      {(teamFilter === 'all' || teamFilter === 'fabled') && (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Fabled and Loric</legend>
          <div className={styles.grid}>
            {fabledIds.filter(matches).map((id) => (
              <button key={id} type="button" className={[styles.card, fabled.includes(id) ? styles.chosen : ''].join(' ')} aria-pressed={fabled.includes(id)} onClick={() => toggleFabled(id)} onMouseEnter={() => setFocused(id)} onFocus={() => setFocused(id)} title={findRole(id)?.ability}>
                <CharacterIcon characterId={id} size={40} />
                <span>{findRole(id)?.name}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </Dialog>
  );
}
