// Cerenovus: each night, chooses a player and a good character they must be "mad" about tomorrow.
import { roleName } from '../../../official/roles';
import { effectFrom } from '../helpers';
import type { CharacterModule } from '../types';

export const cerenovusModule: CharacterModule = {
  id: 'cerenovus',
  night: {
    instruction: () => 'Select the player and the good character, then wake that player to show it.',
    input: () => ({ kind: 'players-and-character', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player, then the good character.', goodOnly: true }),
    resolve: (context) => {
      const target = context.choice.players?.[0];
      const characterId = context.choice.characterId;
      if (target === undefined || !characterId) return [];
      return [{ type: 'effect', effect: effectFrom(context, 'mad', target, `Mad about being the ${roleName(characterId)}`) }];
    },
    showCards: (context) => (context.choice.characterId ? [{ kind: 'selected-you', characterId: 'cerenovus' }, { kind: 'you-are', characterId: context.choice.characterId }] : []),
  },
};
