// Ravenkeeper: if they die at night, they wake to choose a player and learn their character.
import { roleName } from '../../../official/roles';
import { diedDuring } from '../../status/timeline';
import { playerAt } from '../../status/players';
import { registrationNotes } from '../../status/registration';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const ravenkeeperModule: CharacterModule = {
  id: 'ravenkeeper',
  night: {
    wakesWhenKilled: 'any',
    wakeCheck: (context) => {
      if (!context.actor) return null;
      const diedTonight = diedDuring(context.state, context.actor.seat, 'night', context.night);
      return diedTonight
        ? { wakes: true, reason: '' }
        : { wakes: false, reason: `${context.actor.name} did not die tonight. Wake them only if they die before this step.` };
    },
    instruction: () => 'They died tonight. Select the player they choose, then show that character.',
    input: () => ({ kind: 'players-and-character', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player, then the character shown.' }),
    trueAnswer: (context) => {
      const chosen = playerAt(context.state, context.choice.players?.[0] ?? -1);
      if (!chosen?.characterId) return null;
      return infoAnswer(context, `${chosen.name} is the ${roleName(chosen.characterId)}`, registrationNotes(context.state, [chosen]));
    },
    showCards: (context) => (context.choice.characterId ? [{ kind: 'this-player-is', characterId: context.choice.characterId }] : []),
  },
};
