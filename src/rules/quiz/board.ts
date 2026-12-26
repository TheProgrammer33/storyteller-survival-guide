// Quiz boards: a grimoire of seats written as short strings, such as "librarian|drunk:Is The Drunk" or "imp|!dead"
// (spec section 13, Quiz). Parsed into seats the player circle can draw.
import { findRole, isEvilTeam } from '../../official/roles';
import type { SeatView } from '../status/seatTags';

/** A reminder token on a seat: the character it belongs to and its official text. */
export interface BoardReminder {
  from: string;
  text: string;
}

export interface BoardSeat {
  characterId: string;
  reminders: BoardReminder[];
  dead: boolean;
  /** A dead player who has used their ghost vote. */
  voteUsed: boolean;
  alignment: 'good' | 'evil';
}

const flags = new Set(['!dead', '!novote', '!evil', '!good']);

/**
 * Reads one seat. The first part is the character id; then any of `!dead`, `!novote` (dead and ghost vote used),
 * `!evil` or `!good` (alignment other than the character's usual one), and reminders as `character:Text`.
 */
export function parseSeat(text: string): BoardSeat {
  const [characterId = '', ...parts] = text.split('|').map((part) => part.trim());
  const team = findRole(characterId)?.team;
  let alignment: BoardSeat['alignment'] = team && isEvilTeam(team) ? 'evil' : 'good';
  if (parts.includes('!evil')) alignment = 'evil';
  if (parts.includes('!good')) alignment = 'good';
  const reminders = parts.filter((part) => !flags.has(part)).map((part) => {
    const [from = '', ...rest] = part.split(':');
    return { from, text: rest.join(':') };
  });
  const voteUsed = parts.includes('!novote');
  return { characterId, reminders, dead: voteUsed || parts.includes('!dead'), voteUsed, alignment };
}

/** Problems with one seat string: unknown characters, flags or reminder texts. Empty when it is fine. */
export function seatProblems(text: string): string[] {
  const problems: string[] = [];
  const [characterId = '', ...parts] = text.split('|').map((part) => part.trim());
  if (!findRole(characterId)) problems.push(`unknown character "${characterId}"`);
  for (const part of parts) {
    if (part.startsWith('!')) {
      if (!flags.has(part)) problems.push(`unknown flag "${part}"`);
      continue;
    }
    const [from = '', ...rest] = part.split(':');
    const role = findRole(from);
    const reminderText = rest.join(':');
    if (!role) problems.push(`unknown reminder owner "${from}"`);
    else if (![...role.reminders, ...(role.remindersGlobal ?? []), 'Dead'].includes(reminderText)) problems.push(`"${reminderText}" is not a ${role.name} reminder`);
  }
  return problems;
}

/** The label for a reminder token, such as "Poisoned (Poisoner)". Tokens that name their character stand alone. */
export function reminderLabel(reminder: BoardReminder): string {
  const name = findRole(reminder.from)?.name ?? reminder.from;
  return reminder.text.toLowerCase().includes(name.toLowerCase()) ? reminder.text : `${reminder.text} (${name})`;
}

/** The board as seats for the player circle, with names and reminder tokens as each seat's tag line. */
export function boardSeatViews(board: readonly string[], seatNames: readonly string[]): SeatView[] {
  return board.map((text, seat) => {
    const parsed = parseSeat(text);
    const tags = parsed.reminders.map(reminderLabel);
    return {
      seat, name: seatNames[seat] ?? `Player ${seat + 1}`, characterId: parsed.characterId, believedId: null,
      alignment: parsed.alignment, dead: parsed.dead, ghostVoteAvailable: !parsed.voteUsed,
      isTraveller: findRole(parsed.characterId)?.team === 'traveller', tagLine: tags.join(', '), tags,
    };
  });
}
