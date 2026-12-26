// The exact tokens to put in the character holders, which is not always the in-play list (spec section 7).
import { findRole, roleName, hasSpecial } from '../../official/roles';
import type { SetupCharacter } from '../../data/schemas/game';

export interface HolderToken {
  /** The token that goes in the holder. */
  characterId: string;
  count: number;
  /** Set when this token stands in for another character: the player who draws it really is that one. */
  standsInFor?: string;
  note: string;
}

export interface HolderPlan {
  tokens: HolderToken[];
  warnings: string[];
}

function addPlain(tokens: HolderToken[], characterId: string, note: string, count = 1): void {
  const existing = tokens.find((token) => token.characterId === characterId && !token.standsInFor);
  if (existing) existing.count += count;
  else tokens.push({ characterId, count, note });
}

/** Works out the holder tokens from the chosen characters and their details. */
export function planHolders(characters: readonly SetupCharacter[], numbers: Record<string, number> = {}): HolderPlan {
  const tokens: HolderToken[] = [];
  const warnings: string[] = [];
  const demonIds = characters.map((character) => character.characterId).filter((id) => findRole(id)?.team === 'demon');
  for (const character of characters) {
    const id = character.characterId;
    if (id === 'drunk' || id === 'marionette' || id === 'lunatic') {
      if (character.believes) {
        tokens.push({ characterId: character.believes, count: 1, standsInFor: id, note: `Stands in for the ${roleName(id)}. The ${roleName(id)} token stays out.` });
        if (id === 'lunatic' && demonIds.includes(character.believes)) {
          warnings.push(`The Lunatic believes they are the ${roleName(character.believes)}, the same as the real Demon: you need a second ${roleName(character.believes)} token.`);
        }
      } else {
        const whoThey = id === 'drunk' ? 'Townsfolk' : id === 'marionette' ? 'good character' : 'Demon';
        warnings.push(`Choose which ${whoThey} the ${roleName(id)} thinks they are.`);
      }
      continue;
    }
    if (id === 'lilmonsta') continue;
    if (id === 'villageidiot') {
      addPlain(tokens, id, numbers.villageidiot ? `${numbers.villageidiot} extra copies; one extra is drunk.` : '', 1 + (numbers.villageidiot ?? 0));
      continue;
    }
    if (id === 'legion') {
      addPlain(tokens, id, 'One Legion token per Legion player.', Math.max(1, numbers.legion ?? 1));
      continue;
    }
    if (hasSpecial(id, 'bag-disabled')) {
      warnings.push(`${roleName(id)} is marked "not in the bag" in the official data. Check the wiki for how it is dealt.`);
      continue;
    }
    addPlain(tokens, id, '');
  }
  if (characters.some((character) => character.characterId === 'lilmonsta')) warnings.push("Lil' Monsta is not in the holders. The Minions choose who babysits it each night.");
  if (characters.some((character) => character.characterId === 'summoner')) warnings.push('Summoner: no Demon token goes in the holders.');
  return { tokens, warnings };
}

/** Every individual token, one entry per physical token, for "who drew what". */
export function holderTokenList(plan: HolderPlan): { key: string; characterId: string; standsInFor?: string }[] {
  return plan.tokens.flatMap((token) =>
    Array.from({ length: token.count }, (_, index) => ({
      key: `${token.standsInFor ? `${token.standsInFor}:` : ''}${token.characterId}:${index}`,
      characterId: token.characterId,
      ...(token.standsInFor ? { standsInFor: token.standsInFor } : {}),
    })),
  );
}
