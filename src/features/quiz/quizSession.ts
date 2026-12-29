// The state of a quiz in progress and the questions it draws from (spec section 13, Quiz).
import type { QuizLevel, QuizMatch, QuizQuestion } from '../../rules/quiz/bank';

export type QuizLength = 10 | 20 | 'endless';

export interface QuizSession {
  characterIds: string[];
  match: QuizMatch;
  levels: QuizLevel[];
  label: string;
  length: QuizLength;
  queue: QuizQuestion[];
  index: number;
  answered: number;
  right: number;
  /** The option picked for the current question, or null before answering. */
  chosen: number | null;
}
