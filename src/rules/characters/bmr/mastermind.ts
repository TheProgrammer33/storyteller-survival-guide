// Mastermind: if the Demon dies by execution, play one more day; then a player's execution makes their team lose.
import { abilityFails } from '../../status/impairment';
import { playerAt, teamOf } from '../../status/players';
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import type { CharacterModule } from '../types';

export const mastermindModule: CharacterModule = {
  id: 'mastermind',
  reactions: (state, owner) => {
    if (!owner.alive) return [];
    return indexedDeaths(state)
      .filter(({ death }) => death.cause === 'execution' && teamOf(playerAt(state, death.seat) ?? owner) === 'demon')
      .map(({ index }) => `mastermind:${index}`)
      .filter((key) => !isAcknowledged(state, key))
      .map((key) => {
        const works = !abilityFails(state, owner.seat);
        return {
          key,
          title: 'The Demon was executed',
          text: works ? 'The Mastermind is alive: play one more day. Do not announce that the Demon died.' : 'The Mastermind is drunk or poisoned: good wins.',
          reasons: ['Next day: if a good player is executed, evil wins. If an evil player or nobody is executed, good wins.'],
          tone: 'warning',
          actions: [{ label: 'Understood', events: [{ type: 'acknowledge', key }, { type: 'flag', seat: owner.seat, key: 'mastermindDay', value: state.phase.number + 1 }] }],
        };
      });
  },
};
