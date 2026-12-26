// Evil Twin: they and an opposing player know each other; good can't win while both live; evil wins if the good twin is executed.
import { roleName } from '../../../official/roles';
import { setupDetailsFor } from '../../state/gameSetup';
import { nameAt, playerAt } from '../../status/players';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const eviltwinModule: CharacterModule = {
  id: 'eviltwin',
  night: {
    instruction: () => 'Wake both twins to make eye contact. Show each the other\'s character.',
    input: () => null,
    trueAnswer: (context) => {
      const twinSeat = setupDetailsFor(context.state, 'eviltwin')?.twinSeat;
      if (twinSeat === undefined) return infoAnswer(context, 'No good twin chosen yet (Setup, after seating).');
      const twin = playerAt(context.state, twinSeat);
      return infoAnswer(context, `Good twin: ${nameAt(context.state, twinSeat)} (${roleName(twin?.characterId ?? '')})`);
    },
  },
};
