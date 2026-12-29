// One character set: its name, script, player count, characters, details before dealing and notes (spec section 7).
import { useMemo, useState } from 'react';
import { duplicateCharacterSet, setChangesSaved, updateCharacterSet, type SetChanges } from '../../data/characterSets';
import { recentlyUsedCharacters } from '../../data/gameNights';
import { repositories } from '../../data/repositories';
import type { CharacterSet } from '../../data/schemas/content';
import type { SetupCharacter } from '../../data/schemas/game';
import { useLive } from '../../data/useLive';
import { findRole } from '../../official/roles';
import { analyseSetup } from '../../rules/setup/analysis';
import { missingDetails } from '../../rules/setup/details';
import { applyListChange, applyPickChange, withDetail } from '../../rules/setup/setCharacters';
import { tuning } from '../../config/tuning';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import { ReviewNote } from '../../ui/components/ReviewNote';
import { Warnings } from '../../ui/components/Warnings';
import { ChosenCharacters } from '../game/ChosenCharacters';
import { DetailInputs } from '../game/SetupDetails';
import { useScriptCharacters } from '../game/useScriptCharacters';
import { noRecord } from '../../utils/empty';
import { CharacterPicker } from './CharacterPicker';
import { SetupNumberFields } from './SetupNumberFields';
import { setFacts } from './setFacts';
import styles from './sets.module.css';

export function SetEditor({ set, scriptName }: { set: CharacterSet; scriptName: string }) {
  const announce = useAnnounce();
  const [pickerOpen, setPickerOpen] = useState(false);
  const { scripts, scriptCharacterIds } = useScriptCharacters(set.scriptId);
  const recent = useLive(() => recentlyUsedCharacters('', tuning.recentGamesForWarnings), []) ?? noRecord;
  const characterIds = set.characters.map((character) => character.characterId);
  const playerCount = set.playerCount ?? 0;
  const analysis = useMemo(() => analyseSetup(characterIds, playerCount, { numbers: set.setupNumbers, recentlyUsed: recent, fabled: set.fabled }), [characterIds, playerCount, set.setupNumbers, recent, set.fabled]);
  const missing = missingDetails(set.characters, (id) => findRole(id)?.team, playerCount, 'before');

  const save = (changes: SetChanges) => void updateCharacterSet(set.id, changes);
  const setDetail = (characterId: string, changes: Partial<SetupCharacter>) => save((current) => withDetail(current.characters, characterId, changes, current.demonBluffs));
  const duplicate = async () => {
    const copy = await duplicateCharacterSet(set);
    window.location.hash = routeHash('sets', copy.id);
  };
  const close = async () => {
    await setChangesSaved();
    announce(`Saved "${set.title}".`);
    window.location.hash = routeHash('sets');
  };
  const remove = async () => {
    await repositories.characterSets.remove(set.id);
    announce(`Deleted "${set.title}". It can be restored from a backup.`);
    window.location.hash = routeHash('sets');
  };

  return (
    <div className={styles.detail}>
      <div className={styles.titleRow}>
        <input className={styles.nameInput} value={set.title} aria-label="Set name" onChange={(event) => save({ title: event.target.value })} />
        <Button tone="primary" onClick={() => void close()}>Save and close</Button>
      </div>
      <p className={styles.small}>{scriptName}, {setFacts(set)}</p>
      <ReviewNote reasons={set.needsReview} />
      <div className={styles.row}>
        <Button size="small" onClick={() => void duplicate()}>Duplicate</Button>
        <Button size="small" tone="quiet" onClick={() => void remove()}>Delete</Button>
      </div>

      <h3>Script and players</h3>
      <div className={styles.row}>
        <Field label="Script">
          <select value={set.scriptId} onChange={(event) => save({ scriptId: event.target.value })}>
            {scripts.map((script) => <option key={script.id} value={script.id}>{script.name}</option>)}
          </select>
        </Field>
        <Field label="Players (not counting Travellers)">
          <input type="number" min={tuning.minSeats} max={tuning.maxSeats} value={set.playerCount ?? ''} onChange={(event) => save({ playerCount: event.target.value ? Number(event.target.value) : null })} />
        </Field>
      </div>
      {playerCount > 0 && playerCount < 7 && <p className={styles.small}>With 5 or 6 players, the Demon and Minions do not get their usual first-night information.</p>}

      <h3>Characters</h3>
      <ChosenCharacters characters={set.characters} fabled={set.fabled} analysis={analysis} />
      <SetupNumberFields characterIds={characterIds} numbers={set.setupNumbers} onChange={(setupNumbers) => save({ setupNumbers })} />
      <div className={styles.row}>
        <Button tone="primary" onClick={() => setPickerOpen(true)}>Choose characters</Button>
      </div>

      <h3>Before dealing</h3>
      <p className={styles.small}>Bluffs and the other choices made before the tokens go in the holders. Choices that need real players are made in Setup, after seating.</p>
      <DetailInputs when="before" characters={set.characters} seats={[]} scriptCharacterIds={scriptCharacterIds} playerCount={playerCount} setDetail={setDetail} />
      {missing.length > 0 && <Warnings items={missing.map((question) => `Not answered yet: ${question}`)} />}

      <h3>Notes</h3>
      <textarea className={styles.notes} value={set.notes} aria-label="Notes" rows={3} onChange={(event) => save({ notes: event.target.value })} />
      <label className={styles.row}><input type="checkbox" checked={set.isIdea} onChange={(event) => save({ isIdea: event.target.checked })} /> Just an idea for now</label>
      <div className={styles.closeBar}>
        <Button tone="primary" onClick={() => void close()}>Save and close</Button>
        <span className={styles.small}>Changes save as you make them.</span>
      </div>

      <CharacterPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        scriptCharacterIds={scriptCharacterIds}
        chosen={characterIds}
        fabled={set.fabled}
        analysis={analysis}
        onChange={(ids) => save((current) => ({ characters: applyPickChange(current.characters, characterIds, ids) }))}
        onFabledChange={(fabled) => save((current) => ({ fabled: applyListChange(current.fabled, set.fabled, fabled) }))}
      />
    </div>
  );
}
