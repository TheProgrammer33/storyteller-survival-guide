// Clockmaker: starts knowing how many steps from the Demon to its nearest Minion.
import { demons, minions } from '../../status/players';
import { seatDistance } from '../../status/neighbors';
import { infoAnswer } from '../helpers';
import { registrationNotes } from '../../status/registration';
import type { CharacterModule } from '../types';

export const clockmakerModule: CharacterModule = {
  id: 'clockmaker',
  night: {
    instruction: () => 'Show the number of steps from the Demon to its nearest Minion.',
    input: () => ({ kind: 'number', prompt: 'Number shown' }),
    trueAnswer: (context) => {
      const demon = demons(context.state)[0];
      const minionSeats = minions(context.state).map((player) => player.seat);
      if (!demon || !minionSeats.length) return infoAnswer(context, 'No Demon or no Minion in play.');
      const steps = Math.min(...minionSeats.map((seat) => seatDistance(context.state, demon.seat, seat)));
      return infoAnswer(context, `${steps}`, ['Counted the shorter way around the circle, dead or alive.', ...registrationNotes(context.state, context.state.players)]);
    },
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
