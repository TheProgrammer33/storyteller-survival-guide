// The fixed starting facts of a game: script, seats and chosen characters.
import type { SetupCharacter } from '../../data/schemas/game';
import type { Alignment } from '../types';

export interface SetupSeat {
  index: number;
  name: string;
  characterId: string | null;
  believedId: string | null;
  isTraveller: boolean;
  travellerAlignment: Alignment | null;
}

export interface GameSetup {
  scriptEdition: string;
  playerCount: number;
  characters: SetupCharacter[];
  demonBluffs: string[];
  fabled: string[];
  seats: SetupSeat[];
}

/** The setup details recorded for one character, if it is in play. */
export function setupDetailsFor(
  source: { characters: SetupCharacter[] } | { setupCharacters: SetupCharacter[] },
  characterId: string,
): SetupCharacter | undefined {
  const characters = 'setupCharacters' in source ? source.setupCharacters : source.characters;
  return characters.find((character) => character.characterId === characterId);
}
