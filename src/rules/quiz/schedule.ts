// A simple spaced repetition schedule (Leitner boxes): a miss comes back soon, each right answer waits longer.
import type { QuizQuestion } from './bank';

/** Minutes to wait before a question in each box is due again. */
export const boxIntervalsMinutes = [10, 24 * 60, 3 * 24 * 60, 7 * 24 * 60, 21 * 24 * 60] as const;

export interface ProgressLike {
  questionId: string;
  box: number;
  dueAt: string;
  timesCorrect: number;
  timesWrong: number;
}

/** The next box and due time after an answer. */
export function nextReview(previous: ProgressLike | undefined, correct: boolean, now: Date): { box: number; dueAt: string } {
  const box = correct ? Math.min(boxIntervalsMinutes.length - 1, (previous?.box ?? -1) + 1) : 0;
  const minutes = boxIntervalsMinutes[box] ?? 10;
  return { box, dueAt: new Date(now.getTime() + minutes * 60_000).toISOString() };
}

/** Orders a pool: due misses first, then unseen questions, then the rest by due time. Stable for a seed. */
export function orderQuestions(pool: readonly QuizQuestion[], progress: ReadonlyMap<string, ProgressLike>, now: Date, seed: number): QuizQuestion[] {
  const nowIso = now.toISOString();
  const scored = pool.map((question, index) => {
    const entry = progress.get(question.id);
    const shuffle = ((index + 1) * 2654435761 + seed) % 1000;
    let group: number;
    if (entry && entry.dueAt <= nowIso && entry.timesWrong > 0 && entry.box === 0) group = 0;
    else if (!entry) group = 1;
    else if (entry.dueAt <= nowIso) group = 2;
    else group = 3;
    return { question, group, due: entry?.dueAt ?? '', shuffle };
  });
  scored.sort((first, second) => first.group - second.group || (first.group === 3 ? first.due.localeCompare(second.due) : first.shuffle - second.shuffle));
  return scored.map((item) => item.question);
}

/** Characters the owner gets wrong most, with the numbers behind them. */
export function weakCharacters(questions: readonly QuizQuestion[], progress: ReadonlyMap<string, ProgressLike>, limit = 8): { characterId: string; wrong: number; answered: number }[] {
  const totals = new Map<string, { wrong: number; answered: number }>();
  for (const question of questions) {
    const entry = progress.get(question.id);
    if (!entry) continue;
    for (const id of question.characters) {
      const total = totals.get(id) ?? { wrong: 0, answered: 0 };
      total.wrong += entry.timesWrong;
      total.answered += entry.timesWrong + entry.timesCorrect;
      totals.set(id, total);
    }
  }
  return [...totals.entries()]
    .filter(([, total]) => total.wrong > 0)
    .sort((first, second) => second[1].wrong / second[1].answered - first[1].wrong / first[1].answered || second[1].wrong - first[1].wrong)
    .slice(0, limit)
    .map(([characterId, total]) => ({ characterId, ...total }));
}
