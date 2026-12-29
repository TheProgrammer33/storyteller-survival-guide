// The chosen characters as chips, with the live count against the target and any warnings (spec section 7).
import type { SetupCharacter } from '../../data/schemas/game';
import { findRole, isEvilTeam, roleName, teamLabels } from '../../official/roles';
import type { SetupAnalysis } from '../../rules/setup/analysis';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Warnings } from '../../ui/components/Warnings';
import styles from './ChosenCharacters.module.css';

/** A one-line count for a section summary, such as "Townsfolk 5/5 · Outsiders 1/1". */
export function tallySummary(analysis: SetupAnalysis): string {
  return analysis.tallies.map((tally) => `${teamLabels[tally.team]} ${tally.picked}/${tally.target}`).join(' · ');
}

export function ChosenCharacters({ characters, fabled, analysis }: { characters: SetupCharacter[]; fabled: string[]; analysis: SetupAnalysis }) {
  return (
    <>
      <div className={styles.counts}>
        {analysis.tallies.map((tally) => (
          <span key={tally.team} className={tally.ok ? styles.ok : styles.off}>{teamLabels[tally.team]} {tally.picked} of {tally.target}</span>
        ))}
      </div>
      <div className={styles.chips}>
        {characters.map((character) => {
          const team = findRole(character.characterId)?.team;
          return (
            <span key={character.characterId} className={[styles.chip, team && isEvilTeam(team) ? styles.evilChip : ''].join(' ')}>
              <CharacterIcon characterId={character.characterId} size={28} />
              {roleName(character.characterId)}
            </span>
          );
        })}
        {fabled.map((id) => <span key={id} className={styles.chip}><CharacterIcon characterId={id} size={28} />{roleName(id)}</span>)}
      </div>
      <Warnings items={analysis.warnings.map((warning) => warning.text)} />
    </>
  );
}
