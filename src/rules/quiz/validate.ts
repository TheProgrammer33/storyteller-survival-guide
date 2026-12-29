// Checks the question bank (spec section 13): ids, boards, seat references, options, the minimums for each set and
// level, base-script boards kept to their own set, an easy question for every base-script character, and a question
// for every official jinx.
import { allJinxes } from '../../official/jinxes';
import { allRoles, findRole } from '../../official/roles';
import { allQuestions, type QuizQuestion } from './bank';
import { parseSeat, seatProblems, type BoardSeat } from './board';
import { highestSeatIn } from './names';

/** Fewest questions for each set; easy questions must also cover every character of a base script. */
export const setMinimums = { tb: 70, bmr: 70, snv: 70, experimental: 80 } as const;
export const hardMinimums = { tb: 25, bmr: 25, snv: 25, experimental: 15 } as const;

export interface BankReport {
  problems: string[];
  counts: Record<string, number>;
  levels: Record<string, number>;
  written: number;
  experimentalCoverage: { covered: number; total: number };
}

const unseated = new Set(['fabled', 'loric']);

/** Characters that explain a board with no Demon: the Atheist, the Summoner before night 3, or Lil' Monsta's babysitter. */
const noDemonReasons = new Set(['atheist', 'summoner', 'lilmonsta']);

function hasDemonOrReason(seats: readonly BoardSeat[]): boolean {
  return seats.some((seat) => findRole(seat.characterId)?.team === 'demon'
    || noDemonReasons.has(seat.characterId)
    || seat.reminders.some((reminder) => noDemonReasons.has(reminder.from)));
}

/** Problems with one question's board and text. */
export function questionProblems(question: QuizQuestion): string[] {
  const problems: string[] = [];
  const seats = question.board.map(parseSeat);
  question.board.forEach((seat, index) => { for (const problem of seatProblems(seat)) problems.push(`seat ${index}: ${problem}`); });
  if (seats.length < 5 || seats.length > 15) problems.push(`board has ${seats.length} seats; boards have 5 to 15`);
  if (!hasDemonOrReason(seats)) problems.push('no Demon on the board');
  const texts = [question.prompt, question.explanation, ...question.options];
  const highest = Math.max(...texts.map(highestSeatIn), ...question.highlight);
  if (highest >= seats.length) problems.push(`refers to seat ${highest}, but the board has ${seats.length}`);
  const onBoard = new Set(seats.flatMap((seat) => [seat.characterId, ...seat.reminders.map((reminder) => reminder.from)]));
  for (const id of question.characters) {
    const role = findRole(id);
    if (!role) problems.push(`unknown character ${id}`);
    else if (!unseated.has(role.team) && !onBoard.has(id)) problems.push(`${id} is not on the board`);
  }
  if (new Set(question.options.map((option) => option.toLowerCase())).size !== question.options.length) problems.push('options repeat');
  if (question.correct >= question.options.length) problems.push('the right answer is out of range');
  if (!question.sources.length) problems.push('no source');
  return problems;
}

export function validateBank(questions: readonly QuizQuestion[] = allQuestions()): BankReport {
  const problems: string[] = [];
  const ids = new Set<string>();
  const prompts = new Map<string, string>();
  for (const question of questions) {
    if (ids.has(question.id)) problems.push(`Duplicate id: ${question.id}`);
    ids.add(question.id);
    const promptKey = question.prompt.toLowerCase();
    if (question.kind === 'written' && prompts.has(promptKey)) problems.push(`Duplicate prompt: ${question.id} and ${prompts.get(promptKey)}`);
    prompts.set(promptKey, question.id);
    for (const problem of questionProblems(question)) problems.push(`${question.id}: ${problem}`);
  }
  const written = questions.filter((question) => question.kind === 'written');
  const counts: Record<string, number> = {};
  const levels: Record<string, number> = {};
  for (const question of questions) {
    counts[question.set] = (counts[question.set] ?? 0) + 1;
    levels[`${question.set} ${question.level}`] = (levels[`${question.set} ${question.level}`] ?? 0) + 1;
  }
  for (const [set, minimum] of Object.entries(setMinimums)) {
    if ((counts[set] ?? 0) < minimum) problems.push(`${set} has ${counts[set] ?? 0} questions; it needs ${minimum}.`);
  }
  for (const [set, minimum] of Object.entries(hardMinimums)) {
    if ((levels[`${set} hard`] ?? 0) < minimum) problems.push(`${set} has ${levels[`${set} hard`] ?? 0} hard questions; it needs ${minimum}.`);
  }
  for (const edition of ['tb', 'bmr', 'snv'] as const) {
    const taught = new Set(written.filter((question) => question.set === edition && question.level === 'easy').flatMap((question) => question.characters));
    for (const role of allRoles().filter((candidate) => candidate.edition === edition && candidate.team !== 'traveller')) {
      if (!taught.has(role.id)) problems.push(`No easy ${edition} question teaches the ${role.name}.`);
    }
  }
  for (const question of written.filter((candidate) => candidate.set === 'tb' || candidate.set === 'bmr' || candidate.set === 'snv')) {
    const outside = question.board.map((seat) => parseSeat(seat).characterId).filter((id) => findRole(id)?.edition !== question.set);
    if (outside.length) problems.push(`${question.id}: seats from another set (${outside.join(', ')})`);
  }
  const jinxIds = new Set(questions.filter((question) => question.kind === 'jinx').map((question) => question.characters.join('+')));
  for (const jinx of allJinxes()) if (!jinxIds.has(`${jinx.firstId}+${jinx.secondId}`)) problems.push(`No question for the jinx ${jinx.firstId} + ${jinx.secondId}`);
  const experimental = allRoles().filter((role) => role.edition === 'carousel' && role.team !== 'traveller');
  const coveredIds = new Set(written.filter((question) => question.set === 'experimental').flatMap((question) => question.characters));
  const covered = experimental.filter((role) => coveredIds.has(role.id)).length;
  if (covered * 2 <= experimental.length) problems.push(`Experimental questions cover only ${covered} of ${experimental.length} characters.`);
  return { problems, counts, levels, written: written.length, experimentalCoverage: { covered, total: experimental.length } };
}
