// Flagging quiz questions: the flag form after an answer, and the list of flagged questions with export
// (spec section 13, Quiz).
import { useState } from 'react';
import { downloadText } from '../../data/backup';
import { repositories } from '../../data/repositories';
import type { QuizFlag } from '../../data/schemas/quiz';
import { allQuestions, type QuizQuestion } from '../../rules/quiz/bank';
import { fillNames, namesForBoard } from '../../rules/quiz/names';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import styles from './quiz.module.css';

/** A question's prompt with names filled in, for lists outside the board. */
export function promptWithNames(question: QuizQuestion): string {
  return fillNames(question.prompt, namesForBoard(question.id, question.board.length));
}

export function FlagForm({ question, flag, onDone }: { question: QuizQuestion; flag?: QuizFlag; onDone(): void }) {
  const [corrected, setCorrected] = useState(flag?.correctedAnswer ?? '');
  const [note, setNote] = useState(flag?.note ?? '');
  const save = async (hidden: boolean) => {
    const fields = { hidden, correctedAnswer: corrected, note };
    if (flag) await repositories.quizFlags.update(flag.id, fields);
    else await repositories.quizFlags.create({ id: `flag:${question.id}`, questionId: question.id, ...fields });
    onDone();
  };
  return (
    <div className={styles.flag}>
      <Field label="Your corrected answer (optional)"><input value={corrected} onChange={(event) => setCorrected(event.target.value)} /></Field>
      <Field label="Note (optional)"><textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} /></Field>
      <div className={styles.row}>
        <Button size="small" tone="primary" onClick={() => void save(false)}>Save my answer</Button>
        <Button size="small" onClick={() => void save(true)}>Hide this question</Button>
        <Button size="small" tone="quiet" onClick={onDone}>Cancel</Button>
      </div>
    </div>
  );
}

export function FlaggedList({ flags }: { flags: QuizFlag[] }) {
  const byId = new Map(allQuestions().map((question) => [question.id, question]));
  const promptOf = (questionId: string) => {
    const question = byId.get(questionId);
    return question ? promptWithNames(question) : questionId;
  };
  const exportFlags = () => downloadText('quiz-flags.json', JSON.stringify(flags.map((flag) => ({ questionId: flag.questionId, prompt: promptOf(flag.questionId), hidden: flag.hidden, correctedAnswer: flag.correctedAnswer, note: flag.note })), null, 2));
  return (
    <>
      <h3>Flagged questions</h3>
      {!flags.length && <p className={styles.small}>None yet. Flag a question after answering it to hide it or save your own answer.</p>}
      <ul className={styles.flagList}>
        {flags.map((flag) => (
          <li key={flag.id}>
            <p>{promptOf(flag.questionId)}</p>
            <p className={styles.small}>{flag.hidden ? 'Hidden. ' : ''}{flag.correctedAnswer ? `Your answer: ${flag.correctedAnswer}. ` : ''}{flag.note}</p>
            <div className={styles.row}>
              {flag.hidden && <Button size="small" tone="quiet" onClick={() => void repositories.quizFlags.update(flag.id, { hidden: false })}>Show again</Button>}
              <Button size="small" tone="quiet" onClick={() => void repositories.quizFlags.remove(flag.id)}>Remove flag</Button>
            </div>
          </li>
        ))}
      </ul>
      {flags.length > 0 && <Button size="small" onClick={exportFlags}>Export flagged questions</Button>}
    </>
  );
}
