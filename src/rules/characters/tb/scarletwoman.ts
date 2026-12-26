// Scarlet Woman: becomes the Demon if 5 or more players were alive when the Demon died.
import { roleName } from '../../../official/roles';
import { abilityFails } from '../../status/impairment';
import { playerAt, teamOf } from '../../status/players';
import { indexedDeaths, isAcknowledged, livingBeforeDeath } from '../deathPrompts';
import type { CharacterModule } from '../types';

export const scarletwomanModule: CharacterModule = {
  id: 'scarletwoman',
  reactions: (state, owner) => {
    if (!owner.alive || state.ended) return [];
    return indexedDeaths(state)
      .filter(({ death }) => {
        const dead = playerAt(state, death.seat);
        return dead && dead.seat !== owner.seat && teamOf(dead) === 'demon';
      })
      .map(({ index, death }) => ({ key: `scarletwoman:${index}`, index, death }))
      .filter(({ key }) => !isAcknowledged(state, key))
      .map(({ key, index, death }) => {
        const living = livingBeforeDeath(state, index);
        const demon = playerAt(state, death.seat);
        const demonId = demon?.characterId ?? 'imp';
        const triggers = living >= 5 && !abilityFails(state, owner.seat);
        return {
          key,
          title: 'The Demon died',
          text: triggers
            ? `${owner.name} (Scarlet Woman) becomes the ${roleName(demonId)}. The game goes on.`
            : `The Scarlet Woman does not take over.`,
          reasons: [
            `${living} players (not Travellers) were alive when the Demon died; the Scarlet Woman needs 5 or more.`,
            ...(abilityFails(state, owner.seat) ? [`${owner.name} is drunk or poisoned.`] : []),
          ],
          tone: triggers ? 'warning' : 'info',
          actions: triggers
            ? [
                { label: `Make ${owner.name} the ${roleName(demonId)}`, events: [{ type: 'character', seat: owner.seat, characterId: demonId }, { type: 'acknowledge', key }], tone: 'primary' },
                { label: 'Not now', events: [{ type: 'acknowledge', key }] },
              ]
            : [{ label: 'OK', events: [{ type: 'acknowledge', key }] }],
        };
      });
  },
};
