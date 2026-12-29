// Flowergirl: each night after the first, learns if a Demon voted today.
import { demonVotedOn } from '../../status/timeline';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const flowergirlModule: CharacterModule = {
  id: 'flowergirl',
  night: {
    input: () => ({ kind: 'yes-no', prompt: 'What did you show?' }),
    trueAnswer: (context) => infoAnswer(context, demonVotedOn(context.state, context.night - 1) ? 'Yes' : 'No', ['Exile votes do not count. Any Demon, even a dead one, counts.']),
    showCards: (context) => (context.choice.yesNo !== undefined ? [{ kind: 'yes-no', value: context.choice.yesNo }] : []),
  },
};
