// The Quiz tab: choose what to practise and how hard, then answer questions about a grimoire board
// (spec section 13, Quiz).
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import { roleName } from '../../official/roles';
import { everyCharacterId, levelLabels, questionsFor, type QuizLevel } from '../../rules/quiz/bank';
import { namesForBoard } from '../../rules/quiz/names';
import { orderQuestions } from '../../rules/quiz/schedule';
import { none } from '../../utils/empty';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import { useGame } from '../game/GameContext';
import { CharacterChooser } from './CharacterChooser';
import { QuestionView } from './QuestionView';
import { QuizBoard } from './QuizBoard';
import { FlaggedList } from './QuizFlags';
import { QuizProgress } from './QuizProgress';
import type { QuizLength, QuizSession } from './quizSession';
import styles from './quiz.module.css';

type LevelChoice = QuizLevel | 'both';
const levelChoices: { value: LevelChoice; label: string }[] = [
  { value: 'easy', label: levelLabels.easy }, { value: 'hard', label: levelLabels.hard }, { value: 'both', label: 'Both, mixed' },
];

export default function QuizTab(_props: { detail: string[] }) {
  const game = useGame();
  const scripts = useLive(() => repositories.scripts.list(), []) ?? [];
  const progressList = useLive(() => repositories.quizProgress.list(), []) ?? none;
  const flags = useLive(() => repositories.quizFlags.list(), []) ?? none;
  const progress = useMemo(() => new Map(progressList.map((entry) => [entry.questionId, entry])), [progressList]);
  const hidden = useMemo(() => new Set(flags.filter((flag) => flag.hidden).map((flag) => flag.questionId)), [flags]);
  const [source, setSource] = useState<string>(game.bundle ? 'next' : 'tb');
  const [picked, setPicked] = useState<string[]>([]);
  const [levelChoice, setLevelChoice] = useState<LevelChoice>('easy');
  const [length, setLength] = useState<QuizLength>(10);
  const [session, setSession] = useState<QuizSession | null>(null);

  const sourceCharacters = (): { ids: string[]; label: string } => {
    if (source === 'next' && game.bundle) return { ids: game.bundle.script?.characterIds ?? [], label: game.bundle.script?.name ?? 'Next game' };
    if (source === 'characters') return { ids: picked, label: picked.map(roleName).join(', ') || 'Chosen characters' };
    if (source === 'all') return { ids: everyCharacterId(), label: 'Every character' };
    const script = scripts.find((candidate) => candidate.id === source);
    return { ids: script?.characterIds ?? [], label: script?.name ?? source };
  };
  const { ids: chosenIds, label: chosenLabel } = sourceCharacters();
  const levels: QuizLevel[] = levelChoice === 'both' ? ['easy', 'hard'] : [levelChoice];
  const levelKey = levels.join();
  const match = source === 'characters' ? 'about' : 'script';
  const pool = useMemo(() => questionsFor(chosenIds, levelKey.split(',') as QuizLevel[], match).filter((question) => !hidden.has(question.id)), [chosenIds, levelKey, hidden, match]);

  const start = () => {
    const queue = orderQuestions(pool, progress, new Date(), Date.now() % 997);
    setSession({ characterIds: chosenIds, match, levels, label: chosenLabel, length, queue: length === 'endless' ? queue : queue.slice(0, length), index: 0, answered: 0, right: 0, chosen: null });
  };

  const question = session?.queue[session.index];
  const seatNames = useMemo(() => (question ? namesForBoard(question.id, question.board.length) : []), [question]);

  const settings = (
    <div className={styles.left}>
      <h1 className={styles.title}>Quiz</h1>
      <Field label="Questions about">
        <select value={source} onChange={(event) => setSource(event.target.value)}>
          {game.bundle && <option value="next">Whatever I'm running next ({game.bundle.script?.name ?? 'current game'})</option>}
          {scripts.map((script) => <option key={script.id} value={script.id}>{script.name}</option>)}
          <option value="characters">Specific characters</option>
          <option value="all">Every character</option>
        </select>
      </Field>
      {source === 'characters' && <CharacterChooser picked={picked} setPicked={setPicked} />}
      <fieldset className={styles.levels}>
        <legend>How hard</legend>
        {levelChoices.map((choice) => (
          <label key={choice.value}><input type="radio" name="quiz-level" checked={levelChoice === choice.value} onChange={() => setLevelChoice(choice.value)} /> {choice.label}</label>
        ))}
      </fieldset>
      <fieldset className={styles.lengths}>
        <legend>How many</legend>
        {([10, 20, 'endless'] as QuizLength[]).map((value) => (
          <label key={value}><input type="radio" name="quiz-length" checked={length === value} onChange={() => setLength(value)} /> {value === 'endless' ? 'Endless' : value}</label>
        ))}
      </fieldset>
      <p className={styles.small}>{pool.length} questions fit. A question is only used if every character it's about is on your choice.</p>
      <Button tone="primary" onClick={start} disabled={!pool.length}>Start the quiz</Button>
      <QuizProgress pool={pool} progress={progress} />
    </div>
  );

  const position = session ? `Question ${session.index + 1}${session.length === 'endless' ? '' : ` of ${session.queue.length}`}` : '';
  const left = session && question ? <QuizBoard question={question} seatNames={seatNames} answered={session.chosen !== null} position={position} /> : settings;
  const right = session ? (
    <QuestionView session={session} setSession={setSession} progress={progress} flags={flags} seatNames={seatNames} />
  ) : (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Ready when you are</h2>
      <p>Choose what to practise on the left, then start. Each question shows a grimoire: the players, their characters and the reminder tokens. After each answer the players it's about light up, with a plain explanation and a source link.</p>
      <FlaggedList flags={flags} />
    </div>
  );
  return <BookPages listOnLeft={!session} leftLabel={session ? 'Grimoire' : 'Quiz settings'} rightLabel="Question" left={left} right={right} />;
}
