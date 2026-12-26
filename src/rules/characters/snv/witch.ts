// Witch: each night, curses a player who dies if they nominate tomorrow; the ability ends at 3 alive.
import { effectFrom } from '../helpers';
import { livingPlayers } from '../../status/players';
import type { CharacterModule } from '../types';

export const witchModule: CharacterModule = {
  id: 'witch',
  night: {
    wakeCheck: (context) => {
      if (context.actor && !context.actor.alive) return { wakes: false, reason: `${context.actor.name} is dead.` };
      return livingPlayers(context.state).length <= 3 ? { wakes: false, reason: 'Only 3 players live: the Witch has lost her ability.' } : null;
    },
    instruction: () => 'Select the player they curse.',
    input: () => ({ kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player they curse.' }),
    resolve: (context) => {
      const target = context.choice.players?.[0];
      return target === undefined ? [] : [{ type: 'effect', effect: effectFrom(context, 'cursed', target, 'Cursed: dies if they nominate tomorrow') }];
    },
  },
};
