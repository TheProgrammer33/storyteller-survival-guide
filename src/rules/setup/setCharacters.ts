// Pure changes to a list of chosen characters, shared by character sets and games (spec section 7).
import type { SetupCharacter } from '../../data/schemas/game';
import { findRole } from '../../official/roles';
import { detailsFor } from './details';

/** Keeps the characters still chosen, with their details, and adds the newly chosen ones. */
export function withChosenCharacters(characters: readonly SetupCharacter[], chosenIds: readonly string[]): SetupCharacter[] {
  const kept = characters.filter((character) => chosenIds.includes(character.characterId));
  const added = chosenIds
    .filter((id) => !kept.some((character) => character.characterId === id))
    .map((id): SetupCharacter => ({ characterId: id }));
  return [...kept, ...added];
}

/**
 * Applies a change made against `shownIds` (what the screen showed) to `current`, so two quick clicks made before
 * the screen caught up both count.
 */
export function applyPickChange(current: readonly SetupCharacter[], shownIds: readonly string[], pickedIds: readonly string[]): SetupCharacter[] {
  return withChosenCharacters(current, applyListChange(current.map((character) => character.characterId), shownIds, pickedIds));
}

/** The same for a plain list of ids, such as the Fabled. */
export function applyListChange(currentIds: readonly string[], shownIds: readonly string[], pickedIds: readonly string[]): string[] {
  const added = pickedIds.filter((id) => !shownIds.includes(id));
  const removed = shownIds.filter((id) => !pickedIds.includes(id));
  return [...currentIds.filter((id) => !removed.includes(id)), ...added.filter((id) => !currentIds.includes(id))];
}

/** Changes one character's details. The Demon's bluffs are also kept as the setup's `demonBluffs`. */
export function withDetail(
  characters: readonly SetupCharacter[],
  characterId: string,
  changes: Partial<SetupCharacter>,
  demonBluffs: string[],
): { characters: SetupCharacter[]; demonBluffs: string[] } {
  const next = characters.map((character) => (character.characterId === characterId ? { ...character, ...changes } : character));
  const demon = next.find((character) => findRole(character.characterId)?.team === 'demon');
  return { characters: next, demonBluffs: demon?.bluffs ?? demonBluffs };
}

/**
 * The characters a game takes from its set. Everything comes from the set, except answers that need real players
 * ("after seating"), which the game keeps for characters still chosen.
 */
export function charactersFromSet(
  setCharacters: readonly SetupCharacter[],
  gameCharacters: readonly SetupCharacter[],
  playerCount: number,
): SetupCharacter[] {
  return setCharacters.map((fromSet) => {
    const inGame = gameCharacters.find((character) => character.characterId === fromSet.characterId);
    if (!inGame) return { ...fromSet };
    const afterFields = detailsFor(fromSet.characterId, findRole(fromSet.characterId)?.team, playerCount)
      .filter((request) => request.when === 'after')
      .map((request) => request.field);
    const kept: Partial<SetupCharacter> = {};
    for (const field of afterFields) {
      if (inGame[field] !== undefined) Object.assign(kept, { [field]: inGame[field] });
    }
    // The names that go with chosen seats are kept with them.
    if (kept.redHerringSeat !== undefined) kept.redHerring = inGame.redHerring;
    if (kept.grandchildSeat !== undefined) kept.grandchild = inGame.grandchild;
    return { ...fromSet, ...kept };
  });
}
