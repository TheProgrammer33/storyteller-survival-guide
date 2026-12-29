// Setup step 1: pick the character set this game uses, and see what it holds (spec section 7, step 1).
import { chooseSetForGame, createCharacterSet } from '../../data/characterSets';
import { repositories } from '../../data/repositories';
import type { Game } from '../../data/schemas/game';
import { useLive } from '../../data/useLive';
import { findRole, roleName } from '../../official/roles';
import type { SetupAnalysis } from '../../rules/setup/analysis';
import { detailsFor, missingDetails } from '../../rules/setup/details';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import { Warnings } from '../../ui/components/Warnings';
import { ChosenCharacters } from '../game/ChosenCharacters';
import { setFacts } from '../sets/setFacts';
import styles from './Setup.module.css';

/** The answers a set gives before dealing, as "Drunk: Empath" lines. */
function answeredDetails(game: Game, playerCount: number): string[] {
  return game.characters.flatMap((character) => detailsFor(character.characterId, findRole(character.characterId)?.team, playerCount)
    .filter((request) => request.when === 'before')
    .flatMap((request) => {
      const value = character[request.field];
      if (value === undefined || value === '' || (Array.isArray(value) && !value.length)) return [];
      const shown = Array.isArray(value) ? value.flat().map((id) => roleName(String(id))).join(', ') : typeof value === 'string' && findRole(value) ? roleName(value) : String(value);
      const label = request.field === 'bluffs' ? 'bluffs' : request.field === 'believes' ? 'thinks they are' : request.field === 'shows' ? 'is shown' : 'choice';
      return [`${roleName(character.characterId)} ${label}: ${shown}`];
    }));
}

export function SetChoice({ game, started, playerCount, scriptName, analysis }: { game: Game; started: boolean; playerCount: number; scriptName: string; analysis: SetupAnalysis }) {
  const announce = useAnnounce();
  const sets = useLive(() => repositories.characterSets.list(), []) ?? [];
  const scripts = useLive(() => repositories.scripts.list(), []) ?? [];
  const chosen = sets.find((set) => set.id === game.fromSetKey);
  const groups = scripts.map((script) => [script, sets.filter((set) => set.scriptId === script.id).sort((first, second) => (first.playerCount ?? 0) - (second.playerCount ?? 0) || first.title.localeCompare(second.title))] as const).filter(([, list]) => list.length);
  const missing = missingDetails(game.characters, (id) => findRole(id)?.team, playerCount, 'before');
  const answers = answeredDetails(game, playerCount);

  const choose = async (setId: string) => {
    const set = sets.find((candidate) => candidate.id === setId);
    if (!set) return;
    await chooseSetForGame(set, game.id);
    announce(`Using "${set.title}".`);
  };
  const makeSet = async () => {
    window.location.hash = routeHash('sets', (await createCharacterSet(game.scriptId, game.playerCount ?? 8)).id);
  };

  return (
    <div className={styles.column}>
      {sets.length ? (
        <Field label="Character set">
          <select value={chosen?.id ?? ''} disabled={started} onChange={(event) => void choose(event.target.value)}>
            <option value="">Not chosen</option>
            {groups.map(([script, list]) => (
              <optgroup key={script.id} label={script.name}>
                {list.map((set) => <option key={set.id} value={set.id}>{set.title} ({setFacts(set)})</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
      ) : <p>No character sets yet. Make one in the Sets tab, then pick it here.</p>}
      {started && <p className={styles.small}>The game has started, so its set is fixed.</p>}
      {game.fromSetKey && !chosen && <p className={styles.small}>The set this game used was deleted. Its characters are kept below.</p>}
      {game.characters.length > 0 && (
        <>
          <p><strong>{scriptName}</strong>, {playerCount} players</p>
          <ChosenCharacters characters={game.characters} fabled={game.fabled} analysis={analysis} />
          {answers.length > 0 && <ul className={styles.answers}>{answers.map((answer) => <li key={answer}>{answer}</li>)}</ul>}
          {missing.length > 0 && <Warnings items={missing.map((question) => `Not answered in the set: ${question}`)} />}
          {chosen?.notes && <p className={styles.small}>{chosen.notes}</p>}
        </>
      )}
      <div className={styles.row}>
        {chosen && !started && <Button onClick={() => { window.location.hash = routeHash('sets', chosen.id); }}>Edit this set</Button>}
        {!started && <Button onClick={() => void makeSet()}>New set</Button>}
      </div>
    </div>
  );
}
