// The quiz question bank: board questions from src/content/quiz/, each set split into easy and hard, plus board
// questions built from official data (spec section 13, Quiz).
import tbJson from '../../content/quiz/tb.json';
import bmrJson from '../../content/quiz/bmr.json';
import snvJson from '../../content/quiz/snv.json';
import experimentalJson from '../../content/quiz/experimental.json';
import { z } from 'zod';
import { allRoles } from '../../official/roles';
import { wikiUrl } from '../../official/wiki';
import { jinxQuestions } from './generated';
import { fitBoard } from './fitBoard';

/** One written question as it is stored in the JSON files. */
export const writtenQuestionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** The characters the question teaches. It is used only when all of them are on the chosen script. */
  about: z.array(z.string()).min(1),
  /** The grimoire, one seat per string, clockwise from the top. See rules/quiz/board.ts. */
  board: z.array(z.string()).min(5).max(15),
  q: z.string().min(10),
  options: z.array(z.string().min(1)).min(2).max(4),
  answer: z.number().int().min(0).max(3),
  /** Seats to highlight once answered. */
  show: z.array(z.number().int().min(0)).default([]),
  why: z.string().min(5),
  sources: z.array(z.url()).optional(),
  /** True when the official text says it outright; otherwise it follows from the text. */
  stated: z.boolean().optional(),
});
export type WrittenQuestion = z.infer<typeof writtenQuestionSchema>;

export const bankFileSchema = z.object({
  set: z.enum(['tb', 'bmr', 'snv', 'experimental']),
  label: z.string(),
  easy: z.array(writtenQuestionSchema),
  hard: z.array(writtenQuestionSchema),
});

export type QuizSet = 'tb' | 'bmr' | 'snv' | 'experimental' | 'generated';
export type QuizLevel = 'easy' | 'hard';
export type QuizKind = 'written' | 'jinx';

/** A question ready to ask. Text may hold {0}-style seat references, filled in with names when shown. */
export interface QuizQuestion {
  id: string;
  set: QuizSet;
  level: QuizLevel;
  kind: QuizKind;
  characters: string[];
  board: string[];
  prompt: string;
  options: string[];
  correct: number;
  highlight: number[];
  explanation: string;
  sources: string[];
  basis: 'stated' | 'derived';
}

export const setLabels: Record<QuizSet, string> = {
  tb: 'Trouble Brewing', bmr: 'Bad Moon Rising', snv: 'Sects & Violets', experimental: 'Experimental characters', generated: 'Built from official data',
};

export const levelLabels: Record<QuizLevel, string> = { easy: 'Easy: what each character does', hard: 'Hard: tricky situations' };

function fromWritten(question: WrittenQuestion, set: QuizSet, level: QuizLevel): QuizQuestion {
  return {
    id: question.id, set, level, kind: 'written', characters: question.about, board: question.board, prompt: question.q,
    options: question.options, correct: question.answer, highlight: question.show, explanation: question.why,
    sources: question.sources ?? question.about.map(wikiUrl), basis: question.stated ? 'stated' : 'derived',
  };
}

function written(): QuizQuestion[] {
  return [tbJson, bmrJson, snvJson, experimentalJson].flatMap((file) => {
    const parsed = bankFileSchema.parse(file);
    return [
      ...parsed.easy.map((question) => fromWritten(question, parsed.set, 'easy')),
      ...parsed.hard.map((question) => fromWritten(question, parsed.set, 'hard')),
    ];
  });
}

let cache: QuizQuestion[] | null = null;

/** Every question, written and generated. */
export function allQuestions(): QuizQuestion[] {
  cache ??= [...written(), ...jinxQuestions()];
  return cache;
}

/**
 * How a question matches the chosen characters: a script needs every character the question is about, with the board
 * fitted to the script; picked characters need the question to be about at least one of them, on its own board.
 */
export type QuizMatch = 'script' | 'about';

/** Questions at the chosen levels that match the chosen characters (spec section 13). */
export function questionsFor(characterIds: readonly string[], levels: readonly QuizLevel[] = ['easy', 'hard'], match: QuizMatch = 'script'): QuizQuestion[] {
  const allowed = new Set(characterIds);
  const atLevel = allQuestions().filter((question) => levels.includes(question.level));
  if (match === 'about') return atLevel.filter((question) => question.characters.some((id) => allowed.has(id)));
  return atLevel
    .filter((question) => question.characters.every((id) => allowed.has(id)))
    .map((question) => fitBoard(question, characterIds))
    .filter((question): question is QuizQuestion => question !== null);
}

/** Every character id in the official data, for "all characters". */
export function everyCharacterId(): string[] {
  return allRoles().map((role) => role.id);
}
