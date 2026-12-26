// The details the app must ask for at setup, per character (spec section 7, "Details to ask for").
import type { SetupCharacter } from '../../data/schemas/game';
import { findRole, roleName } from '../../official/roles';

export type DetailField = keyof Omit<SetupCharacter, 'characterId' | 'note' | 'isDrunkCopy'>;

export interface DetailRequest {
  field: DetailField;
  question: string;
  /** Asked before dealing tokens, or after seating (when real players are known). */
  when: 'before' | 'after';
  answer: 'character' | 'characters' | 'seat' | 'seats' | 'number' | 'text';
  /** Team filter for character answers. */
  team?: 'townsfolk' | 'outsider' | 'minion' | 'demon' | 'good';
  required: boolean;
}

const firstNightInfo = (team: 'townsfolk' | 'outsider' | 'minion', name: string): DetailRequest[] => [
  { field: 'shows', question: `Which ${name} is shown?`, when: 'before', answer: 'character', team, required: false },
  { field: 'betweenSeats', question: 'Which 2 players are shown?', when: 'after', answer: 'seats', required: false },
];

const detailTable: Record<string, DetailRequest[]> = {
  drunk: [{ field: 'believes', question: 'Which Townsfolk does the Drunk think they are (not in play)?', when: 'before', answer: 'character', team: 'townsfolk', required: true }],
  marionette: [{ field: 'believes', question: 'Which good character does the Marionette think they are?', when: 'before', answer: 'character', team: 'good', required: true }],
  lunatic: [
    { field: 'believes', question: 'Which Demon does the Lunatic think they are?', when: 'before', answer: 'character', team: 'demon', required: true },
    { field: 'bluffs', question: 'Which 3 fake bluffs does the Lunatic see?', when: 'before', answer: 'characters', team: 'good', required: false },
    { field: 'shownMinionSeats', question: 'Which players are shown as the Lunatic\'s Minions?', when: 'after', answer: 'seats', required: false },
  ],
  fortuneteller: [{ field: 'redHerringSeat', question: 'Who is the Fortune Teller\'s red herring (a good player)?', when: 'after', answer: 'seat', required: true }],
  washerwoman: firstNightInfo('townsfolk', 'Townsfolk'),
  librarian: firstNightInfo('outsider', 'Outsider (the Librarian may learn there are none)'),
  investigator: firstNightInfo('minion', 'Minion'),
  grandmother: [{ field: 'grandchildSeat', question: 'Who is the Grandmother\'s grandchild?', when: 'after', answer: 'seat', required: true }],
  eviltwin: [{ field: 'twinSeat', question: 'Who is the opposing (good) twin?', when: 'after', answer: 'seat', required: true }],
  villageidiot: [{ field: 'choice', question: 'Which extra Village Idiot is drunk?', when: 'after', answer: 'text', required: false }],
  bountyhunter: [
    { field: 'evilTownsfolkSeat', question: 'Which Townsfolk player is evil?', when: 'after', answer: 'seat', required: true },
    { field: 'shownEvilSeat', question: 'Which evil player is the Bounty Hunter shown?', when: 'after', answer: 'seat', required: false },
  ],
  snitch: [{ field: 'minionBluffs', question: 'Which 3 bluffs does each Minion see?', when: 'before', answer: 'characters', team: 'good', required: false }],
  xaan: [{ field: 'choice', question: 'What is X (the night all Townsfolk are poisoned)?', when: 'before', answer: 'number', required: true }],
};

/** Characters whose setup choice is "the ability or character involved" (spec table, last-but-one row). */
const setupChoiceCharacters = ['boffin', 'alchemist', 'pixie', 'amnesiac'];

/** Detail requests for one chosen character. Anything not listed needs no setup detail. */
export function detailsFor(characterId: string, team: string | undefined, playerCount: number): DetailRequest[] {
  const listed = detailTable[characterId] ?? (setupChoiceCharacters.includes(characterId)
    ? [{ field: 'choice' as const, question: `${roleName(characterId)}: which ability or character is involved?`, when: 'before' as const, answer: 'character' as const, required: true }]
    : []);
  if (team === 'demon' && characterId !== 'lilmonsta' && playerCount >= 7) {
    return [...listed, { field: 'bluffs', question: 'Which 3 bluffs does the Demon see (good characters not in play)?', when: 'before', answer: 'characters', team: 'good', required: true }];
  }
  return listed;
}

/** Questions still unanswered for a setup. */
export function missingDetails(characters: readonly SetupCharacter[], teamOf: (id: string) => string | undefined, playerCount: number, when?: 'before' | 'after'): string[] {
  const missing: string[] = [];
  for (const character of characters) {
    for (const request of detailsFor(character.characterId, teamOf(character.characterId), playerCount)) {
      if (when && request.when !== when) continue;
      const value = character[request.field];
      const empty = value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
      if (request.required && empty) missing.push(`${roleName(character.characterId)}: ${request.question}`);
    }
  }
  return missing;
}

/** After seating: the Marionette must sit next to the Demon. */
export function marionetteSeatingWarning(seatCharacters: readonly (string | undefined)[]): string | undefined {
  const index = seatCharacters.indexOf('marionette');
  const isDemon = (id: string | undefined): boolean => Boolean(id && findRole(id)?.team === 'demon');
  if (index < 0 || !seatCharacters.some(isDemon)) return undefined;
  const count = seatCharacters.length;
  const neighbours = [seatCharacters[(index + count - 1) % count], seatCharacters[(index + 1) % count]];
  return neighbours.some(isDemon) ? undefined : 'The Marionette must sit next to the Demon.';
}
