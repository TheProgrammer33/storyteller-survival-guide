// Chef: starts knowing how many pairs of evil players sit next to each other.
import { infoAnswer } from '../helpers';
import { registrationNotes } from '../../status/registration';
import type { CharacterModule } from '../types';
import type { GameState } from '../../types';

/** Adjacent evil pairs around the whole circle, dead or alive. */
export function countEvilPairs(state: GameState): number {
  const players = [...state.players].sort((first, second) => first.seat - second.seat);
  let pairs = 0;
  players.forEach((player, index) => {
    const next = players[(index + 1) % players.length];
    if (players.length > 1 && next && player.alignment === 'evil' && next.alignment === 'evil') pairs += 1;
  });
  return pairs;
}

export const chefModule: CharacterModule = {
  id: 'chef',
  night: {
    instruction: () => 'Show the number of pairs of evil players sitting together.',
    input: () => ({ kind: 'number', prompt: 'Number shown' }),
    trueAnswer: (context) =>
      infoAnswer(context, `${countEvilPairs(context.state)}`, [
        'Counts every pair of neighboring evil players, dead or alive. Three in a row make two pairs.',
        ...registrationNotes(context.state, context.state.players),
      ]),
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
