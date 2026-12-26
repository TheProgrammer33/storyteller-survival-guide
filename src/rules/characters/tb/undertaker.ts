// Undertaker: each night after the first, learns which character died by execution today.
import { roleName } from '../../../official/roles';
import { executionOn } from '../../status/timeline';
import { nameAt, playerAt } from '../../status/players';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const undertakerModule: CharacterModule = {
  id: 'undertaker',
  night: {
    wakeCheck: (context) => {
      const execution = executionOn(context.state, context.night - 1);
      if (context.actor && !context.actor.alive) return { wakes: false, reason: `${context.actor.name} is dead.` };
      if (!execution || execution.seat === null || !execution.died) {
        return { wakes: false, reason: 'Nobody died by execution today, so the Undertaker learns nothing.' };
      }
      return null;
    },
    instruction: () => 'Show the character token of the player executed today.',
    input: () => ({ kind: 'character', prompt: 'Character shown' }),
    trueAnswer: (context) => {
      const execution = executionOn(context.state, context.night - 1);
      if (!execution || execution.seat === null) return null;
      const executed = playerAt(context.state, execution.seat);
      const characterId = executed?.characterId;
      return infoAnswer(context, characterId ? roleName(characterId) : 'Unknown', [
        `${nameAt(context.state, execution.seat)} was executed and died.`,
        'A Drunk shows as the Drunk, not the Townsfolk they believed they were.',
        ...(characterId === 'recluse' || characterId === 'spy' ? ['The Recluse or Spy may register as another character. You choose.'] : []),
      ]);
    },
    showCards: (context) => (context.choice.characterId ? [{ kind: 'this-player-is', characterId: context.choice.characterId }] : []),
  },
};
