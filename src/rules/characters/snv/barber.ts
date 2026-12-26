// Barber: if they died today or tonight, the Demon may choose 2 players (not another Demon) to swap characters.
import { roleName } from '../../../official/roles';
import { diedDuring } from '../../status/timeline';
import { playerAt } from '../../status/players';
import type { CharacterModule } from '../types';

export const barberModule: CharacterModule = {
  id: 'barber',
  night: {
    wakeCheck: (context) => {
      if (!context.actor) return null;
      const died = diedDuring(context.state, context.actor.seat, 'day', context.night - 1) ?? diedDuring(context.state, context.actor.seat, 'night', context.night);
      return died ? { wakes: false, reason: '' } : { wakes: false, reason: 'The Barber did not die today or tonight.' };
    },
    instruction: () => 'The Barber died. Wake the Demon: they may choose 2 players (not another Demon) to swap characters.',
    input: () => ({ kind: 'players', count: 2, minimum: 0, allowSelf: true, livingOnly: false, prompt: 'Select the 2 players to swap (or none).' }),
    findings: (context) => {
      const [firstSeat, secondSeat] = context.choice.players ?? [];
      const first = playerAt(context.state, firstSeat ?? -1);
      const second = playerAt(context.state, secondSeat ?? -1);
      if (!first?.characterId || !second?.characterId) return [];
      return [{
        key: 'barber',
        headline: `${first.name} becomes the ${roleName(second.characterId)}; ${second.name} becomes the ${roleName(first.characterId)}.`,
        reasons: ['Alignments stay the same. Wake each to show their new character.'],
        tone: 'warning',
        actions: [{ label: 'Swap them', tone: 'primary', events: [
          { type: 'character', seat: first.seat, characterId: second.characterId },
          { type: 'character', seat: second.seat, characterId: first.characterId },
        ] }],
      }];
    },
  },
};
