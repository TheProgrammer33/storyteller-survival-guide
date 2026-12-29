// Fits a question's board to the characters being quizzed: background seats from another set are swapped for inert
// characters on the chosen list, so a Sects & Violets quiz never shows a Trouble Brewing seat (spec section 13).
import { findRole } from '../../official/roles';
import { parseSeat } from './board';
import { hashText } from './names';
import type { QuizQuestion } from './bank';

/**
 * Background characters that can't change any question's answer: no night action, no setup change, and nothing that
 * bends deaths, alignment or information. Checked by hand against the official abilities.
 */
const inertFillers = new Set(['savant', 'artist', 'slayer', 'fisherman', 'alsaahir', 'virgin', 'saint', 'mutant', 'goblin']);

/** Seats named in the text, highlighted, or the source of a reminder token: these matter to the answer. */
function seatsThatMatter(question: QuizQuestion): Set<number> {
  const named = new Set(question.highlight);
  for (const text of [question.prompt, question.explanation, ...question.options]) {
    for (const match of text.matchAll(/\{(\d+)\}/g)) named.add(Number(match[1]));
  }
  const reminderOwners = new Set(question.board.flatMap((seat) => parseSeat(seat).reminders.map((reminder) => reminder.from)));
  question.board.forEach((seat, index) => { if (reminderOwners.has(parseSeat(seat).characterId)) named.add(index); });
  return named;
}

/** Whether a seat that isn't on the list may be swapped. Generated boards are all filler; written ones only if inert. */
function canSwap(question: QuizQuestion, characterId: string): boolean {
  if (question.characters.includes(characterId)) return false;
  return question.kind === 'jinx' || inertFillers.has(characterId);
}

/**
 * A replacement on the list, of the same team, not already on the board. Inert for written questions; any character
 * for a jinx question, whose answer is the official jinx text whatever else is on the board.
 */
function replacementFor(question: QuizQuestion, seat: number, team: string, allowed: readonly string[], used: Set<string>): string | undefined {
  const needsInert = question.kind !== 'jinx';
  const candidates = allowed.filter((id) => findRole(id)?.team === team && !used.has(id) && (!needsInert || inertFillers.has(id)));
  return candidates[hashText(`${question.id}:${seat}`) % Math.max(1, candidates.length)];
}

/**
 * The question with its board fitted to the allowed characters, or null when a seat from outside the list can't be
 * swapped safely (spec section 13).
 */
export function fitBoard(question: QuizQuestion, allowedIds: readonly string[]): QuizQuestion | null {
  const allowed = new Set(allowedIds);
  const seats = question.board.map(parseSeat);
  if (seats.every((seat) => allowed.has(seat.characterId))) return question;
  const matter = seatsThatMatter(question);
  const used = new Set(seats.map((seat) => seat.characterId));
  const board = [...question.board];
  for (const [index, seat] of seats.entries()) {
    if (allowed.has(seat.characterId)) continue;
    if (matter.has(index) || !canSwap(question, seat.characterId)) return null;
    const replacement = replacementFor(question, index, findRole(seat.characterId)?.team ?? '', allowedIds, used);
    if (!replacement) return null;
    used.add(replacement);
    board[index] = [replacement, ...(board[index] ?? '').split('|').slice(1)].join('|');
  }
  return { ...question, board };
}

