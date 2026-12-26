// The left page during a quiz: the question's grimoire, with the players it is about highlighted once answered.
import { useMemo } from 'react';
import { boardSeatViews } from '../../rules/quiz/board';
import type { QuizQuestion } from '../../rules/quiz/bank';
import { findRole } from '../../official/roles';
import { PlayerCircle } from '../../ui/components/PlayerCircle';
import type { SeatView } from '../../rules/status/seatTags';
import styles from './quiz.module.css';

/** The character's name and ability, like the words on a real token. */
function abilityHint(seat: SeatView): string | undefined {
  const role = seat.characterId ? findRole(seat.characterId) : undefined;
  return role ? `${role.name}: ${role.ability}` : undefined;
}

export function QuizBoard({ question, seatNames, answered, position }: { question: QuizQuestion; seatNames: string[]; answered: boolean; position: string }) {
  const seats = useMemo(() => boardSeatViews(question.board, seatNames), [question.board, seatNames]);
  const alive = seats.filter((seat) => !seat.dead).length;
  return (
    <div className={styles.board} role="group" aria-label="The grimoire for this question">
      <PlayerCircle
        seats={seats}
        activeSeats={answered ? question.highlight : []}
        showIcons
        tagsAsTokens
        seatHint={abilityHint}
        center={
          <>
            <p className={styles.boardTitle}>{position}</p>
            <p className={styles.small}>{alive} of {seats.length} alive</p>
          </>
        }
      />
    </div>
  );
}
