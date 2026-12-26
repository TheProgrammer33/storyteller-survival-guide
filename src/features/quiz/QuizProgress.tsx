// Progress for the chosen questions: how many seen, answers right, due again and weak characters (spec section 13).
import type { QuizProgress as ProgressRecord } from '../../data/schemas/quiz';
import { roleName } from '../../official/roles';
import type { QuizQuestion } from '../../rules/quiz/bank';
import { weakCharacters } from '../../rules/quiz/schedule';
import { nowIso } from '../../utils/time';
import styles from './quiz.module.css';

export function QuizProgress({ pool, progress }: { pool: QuizQuestion[]; progress: ReadonlyMap<string, ProgressRecord> }) {
  const seen = pool.filter((question) => progress.has(question.id));
  const right = seen.reduce((total, question) => total + (progress.get(question.id)?.timesCorrect ?? 0), 0);
  const answered = seen.reduce((total, question) => total + (progress.get(question.id)?.timesCorrect ?? 0) + (progress.get(question.id)?.timesWrong ?? 0), 0);
  const weak = weakCharacters(pool, progress, 6);
  const due = seen.filter((question) => (progress.get(question.id)?.dueAt ?? '') <= nowIso()).length;
  return (
    <section className={styles.progress} aria-label="Progress">
      <h2 className={styles.group}>Progress for this choice</h2>
      <p>Seen {seen.length} of {pool.length} questions. {answered > 0 ? `${right} of ${answered} answers right.` : 'No answers yet.'} {due > 0 ? `${due} due again.` : ''}</p>
      {weak.length > 0 && <p className={styles.small}>Weak spots: {weak.map((item) => `${roleName(item.characterId)} (${item.wrong} wrong of ${item.answered})`).join(', ')}</p>}
    </section>
  );
}
