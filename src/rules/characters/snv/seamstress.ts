// Seamstress: once per game, at night, chooses 2 players (not themself) and learns if they share an alignment.
import { playerAt } from '../../status/players';
import { registrationNotes } from '../../status/registration';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const seamstressModule: CharacterModule = {
  id: 'seamstress',
  night: {
    instruction: () => 'Ask if they use their ability. If so, select the 2 players and nod or shake.',
    input: () => ({ kind: 'players', count: 2, minimum: 0, allowSelf: false, livingOnly: false, prompt: 'Select the 2 players (or none).' }),
    trueAnswer: (context) => {
      const chosen = (context.choice.players ?? []).map((seat) => playerAt(context.state, seat)).filter((player) => player !== undefined);
      if (chosen.length < 2) return null;
      const same = chosen[0]!.alignment === chosen[1]!.alignment;
      return infoAnswer(context, same ? 'Yes, same alignment' : 'No, different alignments', registrationNotes(context.state, chosen));
    },
    resolve: (context) => (context.actor && context.choice.players?.length ? [{ type: 'ability-used', seat: context.actor.seat, used: true }] : []),
    showCards: (context) => (context.choice.yesNo !== undefined ? [{ kind: 'yes-no', value: context.choice.yesNo }] : []),
  },
};
