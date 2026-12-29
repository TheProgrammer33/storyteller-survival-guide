// Poisoner: each night, chooses a player who is poisoned tonight and tomorrow day.
import { effectFrom } from '../helpers';
import type { CharacterModule } from '../types';

export const poisonerModule: CharacterModule = {
  id: 'poisoner',
  night: {
    input: () => ({ kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Their choice: click the player they poison.' }),
    resolve: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined) return [];
      return [{ type: 'effect', effect: effectFrom(context, 'poisoned', target, 'Poisoned until dusk') }];
    },
  },
};
