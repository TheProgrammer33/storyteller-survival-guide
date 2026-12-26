// Dreamer: each night, chooses a player (not themself or a Traveller) and learns 1 good and 1 evil character, 1 correct.
import { roleName } from '../../../official/roles';
import { playerAt, teamOf } from '../../status/players';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const dreamerModule: CharacterModule = {
  id: 'dreamer',
  night: {
    instruction: () => 'Select the player they choose, then show 1 good and 1 evil character token.',
    input: () => ({ kind: 'players', count: 1, allowSelf: false, livingOnly: false, prompt: 'Select the player they choose.' }),
    trueAnswer: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      if (!target?.characterId) return null;
      const team = teamOf(target);
      const falseSide = team === 'townsfolk' || team === 'outsider' ? 'any Minion or Demon' : 'any Townsfolk or Outsider';
      return infoAnswer(context, `${roleName(target.characterId)}, plus ${falseSide}`, [`${target.name} is really the ${roleName(target.characterId)}.`]);
    },
    showCards: (context) => (context.choice.characterId ? [{ kind: 'this-player-is', characterId: context.choice.characterId }] : []),
  },
};
