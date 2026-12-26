// Sage: if the Demon kills them, they learn that it is 1 of 2 players.
import { diedDuring } from '../../status/timeline';
import { demons } from '../../status/players';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const sageModule: CharacterModule = {
  id: 'sage',
  night: {
    wakesWhenKilled: ['demon'],
    wakeCheck: (context) => {
      if (!context.actor) return null;
      const death = diedDuring(context.state, context.actor.seat, 'night', context.night);
      return death?.cause === 'demon' ? { wakes: true, reason: '' } : { wakes: false, reason: 'The Sage wakes only if the Demon killed them tonight.' };
    },
    instruction: () => 'The Demon killed them. Point to 2 players, one of whom is the Demon.',
    input: () => ({ kind: 'players', count: 2, allowSelf: false, livingOnly: false, prompt: 'Select the 2 players shown.' }),
    trueAnswer: (context) => infoAnswer(context, `The Demon is ${demons(context.state).map((player) => player.name).join(' or ')}; add any other player.`),
  },
};
