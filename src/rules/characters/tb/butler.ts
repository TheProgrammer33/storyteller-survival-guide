// Butler: each night, chooses a master (not themself); tomorrow they may only vote if the master votes too.
import { effectFrom } from '../helpers';
import type { CharacterModule } from '../types';

export const butlerModule: CharacterModule = {
  id: 'butler',
  night: {
    instruction: () => 'Select the player they choose as their master.',
    input: () => ({ kind: 'players', count: 1, allowSelf: false, livingOnly: false, prompt: 'Select their master.' }),
    resolve: (context) => {
      const master = context.choice.players?.[0];
      if (master === undefined || !context.actor) return [];
      return [{ type: 'effect', effect: { ...effectFrom(context, 'master', master, `Master of ${context.actor.name}`), pausesWhileSourceImpaired: false } }];
    },
  },
};
