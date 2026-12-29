// The right page during a quiz: the question about the board, the options, then the explanation and source
// (spec section 13, Quiz).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import type { QuizFlag, QuizProgress } from '../../data/schemas/quiz';
import { roleName } from '../../official/roles';
import { questionsFor, setLabels, type QuizQuestion } from '../../rules/quiz/bank';
import { fillNames } from '../../rules/quiz/names';
import { nextReview, orderQuestions } from '../../rules/quiz/schedule';
import { usePageShortcuts } from '../../app/pageShortcuts';
import { nowIso } from '../../utils/time';
import { Button } from '../../ui/components/Button';
import { BoardCharacters } from './BoardCharacters';
import { FlagForm } from './QuizFlags';
import type { QuizSession } from './quizSession';
import styles from './quiz.module.css';

interface QuestionViewProps {
  session: QuizSession;
  setSession(session: QuizSession | null): void;
  progress: ReadonlyMap<string, QuizProgress>;
  flags: QuizFlag[];
  seatNames: string[];
}

async function recordAnswer(question: QuizQuestion, correct: boolean, previous: QuizProgress | undefined): Promise<void> {
  const review = nextReview(previous, correct, new Date());
  const fields = { box: review.box, dueAt: review.dueAt, lastAnsweredAt: nowIso(), timesCorrect: (previous?.timesCorrect ?? 0) + (correct ? 1 : 0), timesWrong: (previous?.timesWrong ?? 0) + (correct ? 0 : 1) };
  if (previous) await repositories.quizProgress.update(previous.id, fields);
  else await repositories.quizProgress.create({ id: `quiz:${question.id}`, questionId: question.id, ...fields });
}

function sourceName(url: string): string {
  return decodeURIComponent(url.split('/').pop() ?? url).replace(/_/g, ' ');
}

export function QuestionView({ session, setSession, progress, flags, seatNames }: QuestionViewProps) {
  const question = session.queue[session.index];
  const flag = question ? flags.find((candidate) => candidate.questionId === question.id) : undefined;
  const [flagging, setFlagging] = useState(false);

  const next = () => {
    if (session.chosen === null) return;
    const atEnd = session.index + 1 >= session.queue.length;
    if (atEnd && session.length === 'endless') {
      const pool = questionsFor(session.characterIds, session.levels, session.match);
      setSession({ ...session, queue: orderQuestions(pool, progress, new Date(), Date.now() % 997), index: 0, chosen: null });
    } else setSession({ ...session, index: session.index + 1, chosen: null });
    setFlagging(false);
  };
  usePageShortcuts({ onEnter: next });

  if (!question) {
    return (
      <div className={styles.detail}>
        <h2 className={styles.heading}>Done</h2>
        <p className={styles.score}>{session.right} of {session.answered} right.</p>
        <p>Missed questions will come back sooner next time.</p>
        <div className={styles.row}><Button tone="primary" onClick={() => setSession(null)}>Back to the start</Button></div>
      </div>
    );
  }

  const named = (text: string) => fillNames(text, seatNames);
  const answer = (index: number) => {
    if (session.chosen !== null) return;
    const correct = index === question.correct;
    setSession({ ...session, chosen: index, answered: session.answered + 1, right: session.right + (correct ? 1 : 0) });
    void recordAnswer(question, correct, progress.get(question.id));
  };
  const answered = session.chosen !== null;
  return (
    <div className={styles.detail}>
      <p className={styles.small}>{question.level === 'easy' ? 'Easy' : 'Hard'} · {setLabels[question.set]} · {question.characters.map(roleName).join(', ')}</p>
      <h2 className={styles.prompt}>{named(question.prompt)}</h2>
      <ol className={styles.options}>
        {question.options.map((option, index) => {
          const state = !answered ? '' : index === question.correct ? styles.right : index === session.chosen ? styles.wrong : '';
          return (
            <li key={index}>
              <button type="button" className={[styles.option, state].join(' ')} onClick={() => answer(index)} disabled={answered} aria-pressed={session.chosen === index}>
                <span className={styles.letter}>{'ABCD'[index]}</span> {named(option)}
                {answered && index === question.correct && <span className={styles.mark}> ✓ Right answer</span>}
                {answered && index === session.chosen && index !== question.correct && <span className={styles.mark}> ✗ Your answer</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {answered && (
        <div className={styles.explain} aria-live="polite">
          <p className={session.chosen === question.correct ? styles.rightResult : styles.wrongResult}><strong>{session.chosen === question.correct ? '✓ Right.' : '✗ Not quite.'}</strong> {named(question.explanation)}</p>
          {flag?.correctedAnswer && <p className={styles.note}><strong>Your answer:</strong> {flag.correctedAnswer}{flag.note ? ` (${flag.note})` : ''}</p>}
          <p className={styles.small}>
            Source: {question.sources.map((url, index) => <span key={url}>{index > 0 ? ', ' : ''}<a href={url} target="_blank" rel="noreferrer noopener">{sourceName(url)}</a></span>)}
            {question.basis === 'derived' ? '. Worked out from the official ability or jinx text.' : '. The source states this.'}
          </p>
          <div className={styles.row}>
            <Button tone="primary" onClick={next} aria-keyshortcuts="Enter">Next question</Button>
            <Button tone="quiet" onClick={() => setFlagging(!flagging)}>Flag this question</Button>
            <Button tone="quiet" onClick={() => setSession({ ...session, queue: [] })}>Stop</Button>
          </div>
          {flagging && <FlagForm question={question} flag={flag} onDone={() => setFlagging(false)} />}
        </div>
      )}
      <BoardCharacters question={question} />
    </div>
  );
}
