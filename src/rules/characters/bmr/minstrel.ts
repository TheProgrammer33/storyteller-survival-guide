// Minstrel: when a Minion dies by execution, all other players (except Travellers) are drunk until dusk tomorrow.
import { abilityFails } from '../../status/impairment';
import { playerAt, teamOf } from '../../status/players';
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import type { CharacterModule } from '../types';
import type { EngineEvent } from '../../events';

export const minstrelModule: CharacterModule = {
  id: 'minstrel',
  reactions: (state, owner) => {
    if (!owner.alive) return [];
    return indexedDeaths(state)
      .filter(({ death }) => death.cause === 'execution' && teamOf(playerAt(state, death.seat) ?? owner) === 'minion')
      .map(({ index, death }) => ({ key: `minstrel:${index}`, day: death.phase.number }))
      .filter(({ key }) => !isAcknowledged(state, key))
      .map(({ key, day }) => {
        const works = !abilityFails(state, owner.seat);
        const events: EngineEvent[] = state.players
          .filter((player) => player.seat !== owner.seat && !player.isTraveller)
          .map((player) => ({
            type: 'effect',
            effect: {
              id: `minstrel:${day}:${player.seat}`, kind: 'drunk', target: player.seat,
              source: { seat: owner.seat, characterId: 'minstrel' }, endsAt: { at: 'dusk', number: day + 1 },
              endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: 'Drunk until dusk tomorrow',
            },
          }));
        return {
          key,
          title: 'A Minion died by execution',
          text: works ? 'Everyone except the Minstrel and Travellers is drunk until dusk tomorrow.' : 'The Minstrel is drunk or poisoned: nothing happens.',
          reasons: ['Minstrel: only an execution death counts, not a night death.'],
          tone: works ? 'warning' : 'info',
          actions: works
            ? [{ label: 'Make everyone drunk', events: [...events, { type: 'acknowledge', key }], tone: 'primary' }, { label: 'Not now', events: [{ type: 'acknowledge', key }] }]
            : [{ label: 'OK', events: [{ type: 'acknowledge', key }] }],
        };
      });
  },
};
