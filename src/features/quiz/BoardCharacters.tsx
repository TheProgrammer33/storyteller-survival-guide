// The characters on a quiz board with their ability text, like the words printed on a real token (spec section 13, Quiz).
import { parseSeat } from '../../rules/quiz/board';
import type { QuizQuestion } from '../../rules/quiz/bank';
import { findRole } from '../../official/roles';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import styles from './quiz.module.css';

/** Every character the question needs, in seat order, then any it is about that has no seat (such as a Fabled). */
export function boardCharacterIds(question: QuizQuestion): string[] {
  const seated = question.board.map((seat) => parseSeat(seat).characterId);
  return [...new Set([...seated, ...question.characters])];
}

export function BoardCharacters({ question }: { question: QuizQuestion }) {
  return (
    <section className={styles.boardCharacters} aria-label="Characters on this board">
      <h3 className={styles.small}>Characters on this board</h3>
      <ul>
        {boardCharacterIds(question).map((characterId) => {
          const role = findRole(characterId);
          if (!role) return null;
          return (
            <li key={characterId} className={question.characters.includes(characterId) ? styles.aboutCharacter : undefined}>
              <CharacterIcon characterId={characterId} size={32} />
              <span><strong>{role.name}</strong> {role.ability}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
