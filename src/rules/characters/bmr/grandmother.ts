// Grandmother: starts knowing a good player and their character; dies if the Demon kills them.
import { roleName } from '../../../official/roles';
import { setupDetailsFor } from '../../state/gameSetup';
import { abilityFails } from '../../status/impairment';
import { nameAt, playerAt } from '../../status/players';
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

export const grandmotherModule: CharacterModule = {
  id: 'grandmother',
  night: {
    instruction: () => 'Point to the grandchild and show their character token.',
    input: () => null,
    trueAnswer: (context) => {
      const seat = setupDetailsFor(context.state, 'grandmother')?.grandchildSeat;
      if (seat === undefined) return infoAnswer(context, 'No grandchild chosen yet (Setup, after seating).');
      const grandchild = playerAt(context.state, seat);
      return infoAnswer(context, `${nameAt(context.state, seat)} is the ${roleName(grandchild?.characterId ?? '')}`);
    },
    showCards: (context) => {
      const seat = setupDetailsFor(context.state, 'grandmother')?.grandchildSeat;
      const characterId = seat === undefined ? undefined : playerAt(context.state, seat)?.characterId;
      return characterId ? [{ kind: 'this-player-is', characterId }] : [];
    },
  },
  reactions: (state, owner) => {
    const grandchildSeat = setupDetailsFor(state, 'grandmother')?.grandchildSeat;
    if (grandchildSeat === undefined || !owner.alive) return [];
    return indexedDeaths(state)
      .filter(({ death }) => death.seat === grandchildSeat && death.cause === 'demon')
      .map(({ index }) => `grandmother:${index}`)
      .filter((key) => !isAcknowledged(state, key))
      .map((key) => {
        const works = !abilityFails(state, owner.seat);
        return {
          key,
          title: 'The Demon killed the grandchild',
          text: works ? `${owner.name} (Grandmother) dies too.` : `${owner.name} is drunk or poisoned, so does not die.`,
          reasons: ['Grandmother: "If the Demon kills them, you die too." Other deaths of the grandchild do not count.'],
          tone: works ? 'death' : 'info',
          actions: works
            ? [{ label: `Mark ${owner.name} dead`, events: [{ type: 'death', seat: owner.seat, cause: 'ability', sourceCharacterId: 'grandmother' }, { type: 'acknowledge', key }], tone: 'danger' }, { label: 'Not now', events: [{ type: 'acknowledge', key }] }]
            : [{ label: 'OK', events: [{ type: 'acknowledge', key }] }],
        };
      });
  },
};
