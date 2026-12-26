// Puts first names on a quiz board and into its text: {0} is the player in seat 0 (spec section 13, Quiz).
import namesFile from '../../content/quiz/names.json';

const names: readonly string[] = namesFile.names;

/** A stable number from a string, so a question always gets the same names. */
export function hashText(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) value = Math.imul(value ^ text.charCodeAt(index), 16777619) >>> 0;
  return value;
}

/** The names for a board of this size, starting at a place in the list chosen by the question id. */
export function namesForBoard(questionId: string, seatCount: number): string[] {
  const start = hashText(questionId) % names.length;
  return Array.from({ length: seatCount }, (_, seat) => names[(start + seat) % names.length] ?? `Player ${seat + 1}`);
}

/** Replaces {0}, {1} and so on with the names of those seats. */
export function fillNames(text: string, seatNames: readonly string[]): string {
  return text.replace(/\{(\d+)\}/g, (whole, seat: string) => seatNames[Number(seat)] ?? whole);
}

/** The highest seat number a text refers to, or -1. */
export function highestSeatIn(text: string): number {
  return Math.max(-1, ...[...text.matchAll(/\{(\d+)\}/g)].map((match) => Number(match[1])));
}

export const boardNameCount = names.length;
