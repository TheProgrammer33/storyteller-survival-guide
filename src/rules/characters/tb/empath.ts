// Empath: each night, learns how many of their 2 alive neighbors are evil.
import { infoAnswer } from '../helpers';
import { neighbors } from '../../status/neighbors';
import { registrationNotes } from '../../status/registration';
import type { CharacterModule } from '../types';
import { joinNames } from '../../../utils/text';

export const empathModule: CharacterModule = {
  id: 'empath',
  night: {
    instruction: () => 'Show how many of their 2 alive neighbors are evil.',
    input: () => ({ kind: 'number', prompt: 'Number shown' }),
    trueAnswer: (context) => {
      if (!context.actor) return null;
      const around = neighbors(context.state, context.actor.seat, true);
      const evilCount = around.filter((player) => player.alignment === 'evil').length;
      return infoAnswer(context, `${evilCount}`, [
        `Alive neighbors: ${joinNames(around.map((player) => player.name))}. Dead players are skipped.`,
        ...registrationNotes(context.state, around),
      ]);
    },
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
