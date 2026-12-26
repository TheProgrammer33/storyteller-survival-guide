// Monk: each night after the first, chooses a player (not themself) who is safe from the Demon tonight.
import { effectFrom } from '../helpers';
import type { CharacterModule } from '../types';

export const monkModule: CharacterModule = {
  id: 'monk',
  night: {
    instruction: () => 'Select the player they protect from the Demon tonight.',
    input: () => ({ kind: 'players', count: 1, allowSelf: false, livingOnly: false, prompt: 'Select the player they protect.' }),
    resolve: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined) return [];
      return [{ type: 'effect', effect: effectFrom(context, 'safe-from-demon', target, 'Safe from the Demon tonight', { endsAt: { at: 'dawn', number: context.night } }) }];
    },
  },
};
