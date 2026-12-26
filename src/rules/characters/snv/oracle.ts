// Oracle: each night after the first, learns how many dead players are evil.
import { registersDead } from '../../status/players';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const oracleModule: CharacterModule = {
  id: 'oracle',
  night: {
    instruction: () => 'Show how many dead players are evil.',
    input: () => ({ kind: 'number', prompt: 'Number shown' }),
    trueAnswer: (context) => {
      const deadEvil = context.state.players.filter((player) => registersDead(player) && player.alignment === 'evil');
      return infoAnswer(context, `${deadEvil.length}`, ['Counts players dead at dawn, including good characters turned evil.']);
    },
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
