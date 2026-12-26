// Fortune Teller: each night, chooses 2 players and learns if either is a Demon; one good player is a red herring.
import { setupDetailsFor } from '../../state/gameSetup';
import { nameAt, playerAt, teamOf } from '../../status/players';
import { registrationNotes } from '../../status/registration';
import { chosenNames, infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const fortunetellerModule: CharacterModule = {
  id: 'fortuneteller',
  night: {
    instruction: () => 'Select the 2 players they choose, then nod yes or shake no.',
    input: () => ({ kind: 'players', count: 2, allowSelf: true, livingOnly: false, prompt: 'Select the 2 players they choose.' }),
    trueAnswer: (context) => {
      const chosen = (context.choice.players ?? []).map((seat) => playerAt(context.state, seat)).filter((player) => player !== undefined);
      if (chosen.length < 2) return null;
      const herringSeat = setupDetailsFor(context.state, 'fortuneteller')?.redHerringSeat;
      const demonChosen = chosen.some((player) => teamOf(player) === 'demon');
      const herringChosen = chosen.some((player) => player.seat === herringSeat);
      const reasons = [
        herringSeat === undefined ? 'No red herring has been set yet (Setup, after seating).' : `The red herring is ${nameAt(context.state, herringSeat)}.`,
        'A dead Demon still counts.',
        ...registrationNotes(context.state, chosen),
      ];
      const answer = demonChosen || herringChosen ? 'Yes' : 'No';
      return infoAnswer(context, `${answer} (${chosenNames(context.state, context.choice.players)})`, reasons);
    },
    showCards: (context) => (context.choice.yesNo !== undefined ? [{ kind: 'yes-no', value: context.choice.yesNo }] : []),
  },
};
