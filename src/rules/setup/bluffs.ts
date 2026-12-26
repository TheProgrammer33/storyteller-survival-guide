// Suggested Demon bluffs: good characters on the script that are not in play (spec section 7).
import { findRole, isGoodTeam } from '../../official/roles';
import type { SetupCharacter } from '../../data/schemas/game';

export interface BluffOption {
  characterId: string;
  easyToClaim: boolean;
}

/**
 * Good characters not in play and not believed by the Drunk or Marionette. "Easy to claim" marks characters with
 * no first-night information to make up (a heuristic, recorded in docs/DECISIONS.md).
 */
export function bluffOptions(scriptCharacterIds: readonly string[], characters: readonly SetupCharacter[]): BluffOption[] {
  const taken = new Set(characters.flatMap((character) => [character.characterId, character.believes].filter((id): id is string => Boolean(id))));
  return scriptCharacterIds
    .filter((id) => {
      const role = findRole(id);
      return role && isGoodTeam(role.team) && !taken.has(id);
    })
    .map((id) => ({ characterId: id, easyToClaim: !findRole(id)?.firstNightReminder }));
}

/** Picks three suggested bluffs, easy ones first, in a stable order from a seed. */
export function suggestBluffs(options: readonly BluffOption[], seed = 0): string[] {
  const sorted = [...options].sort((first, second) => Number(second.easyToClaim) - Number(first.easyToClaim));
  const rotated = sorted.slice(seed % Math.max(1, sorted.length)).concat(sorted.slice(0, seed % Math.max(1, sorted.length)));
  return rotated.slice(0, 3).map((option) => option.characterId);
}
