// Records for quiz progress (spaced repetition) and flagged questions (spec section 13).
import { z } from 'zod';
import { baseRecordShape } from './base';

export const quizProgressSchema = z.object({
  ...baseRecordShape,
  questionId: z.string(),
  box: z.number().int().min(0).default(0),
  dueAt: z.string(),
  timesCorrect: z.number().int().default(0),
  timesWrong: z.number().int().default(0),
  lastAnsweredAt: z.string().nullable().default(null),
});
export type QuizProgress = z.infer<typeof quizProgressSchema>;

export const quizFlagSchema = z.object({
  ...baseRecordShape,
  questionId: z.string(),
  hidden: z.boolean().default(false),
  correctedAnswer: z.string().default(''),
  note: z.string().default(''),
});
export type QuizFlag = z.infer<typeof quizFlagSchema>;
