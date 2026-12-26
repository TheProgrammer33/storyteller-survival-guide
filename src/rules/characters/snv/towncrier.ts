// Town Crier: each night after the first, learns if a Minion nominated today.
import { minionNominatedOn } from '../../status/timeline';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const towncrierModule: CharacterModule = {
  id: 'towncrier',
  night: {
    instruction: () => 'Nod if a Minion nominated today, shake if not.',
    input: () => ({ kind: 'yes-no', prompt: 'What did you show?' }),
    trueAnswer: (context) => infoAnswer(context, minionNominatedOn(context.state, context.night - 1) ? 'Yes' : 'No', ['The Spy or Recluse may register differently: you choose.']),
    showCards: (context) => (context.choice.yesNo !== undefined ? [{ kind: 'yes-no', value: context.choice.yesNo }] : []),
  },
};
