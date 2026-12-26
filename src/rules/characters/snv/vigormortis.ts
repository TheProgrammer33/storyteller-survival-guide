// Vigormortis: kills each night after the first; Minions it kills keep their ability and poison a Townsfolk neighbor.
import { nearestOfTeam } from '../../status/neighbors';
import { playerAt, teamOf } from '../../status/players';
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import { demonKillBehaviour } from '../demonKill';
import type { CharacterModule } from '../types';

export const vigormortisModule: CharacterModule = {
  id: 'vigormortis',
  night: demonKillBehaviour('vigormortis', 1),
  reactions: (state, owner) =>
    indexedDeaths(state)
      .filter(({ death }) => death.sourceCharacterId === 'vigormortis' && teamOf(playerAt(state, death.seat) ?? owner) === 'minion')
      .map(({ index, death }) => ({ key: `vigormortis:${index}`, minionSeat: death.seat }))
      .filter(({ key }) => !isAcknowledged(state, key))
      .map(({ key, minionSeat }) => {
        const minion = playerAt(state, minionSeat);
        const options = nearestOfTeam(state, minionSeat, 'townsfolk');
        return {
          key,
          title: 'The Vigormortis killed a Minion',
          text: `${minion?.name ?? 'The Minion'} keeps their ability. Choose which nearest Townsfolk they poison.`,
          reasons: ['Lasts while the Vigormortis is alive and healthy.'],
          tone: 'warning',
          actions: [
            ...options.map((townsfolk) => ({
              label: `Poison ${townsfolk.name}`,
              events: [
                { type: 'flag' as const, seat: minionSeat, key: 'keepsAbility', value: true },
                { type: 'effect' as const, effect: { id: `vigormortis:${minionSeat}`, kind: 'poisoned' as const, target: townsfolk.seat, source: { seat: owner.seat, characterId: 'vigormortis' }, endsAt: null, endsOnSourceDeath: true, pausesWhileSourceImpaired: true, label: 'Poisoned (Vigormortis Minion neighbor)' } },
                { type: 'acknowledge' as const, key },
              ],
            })),
            { label: 'Not now', events: [{ type: 'acknowledge' as const, key }] },
          ],
        };
      }),
};
