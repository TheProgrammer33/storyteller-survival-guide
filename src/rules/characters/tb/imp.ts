// Imp: each night after the first, chooses a player who dies; if it kills itself, a Minion becomes the Imp.
import { minions } from '../../status/players';
import { isAcknowledged, indexedDeaths } from '../deathPrompts';
import { demonKillBehaviour } from '../demonKill';
import type { CharacterModule } from '../types';

export const impModule: CharacterModule = {
  id: 'imp',
  night: demonKillBehaviour('imp', 1),
  reactions: (state, owner) =>
    indexedDeaths(state)
      .filter(({ death }) => death.seat === owner.seat && death.cause === 'demon' && death.sourceCharacterId === 'imp' && death.phase.kind === 'night')
      .map(({ index }) => ({ key: `imp-starpass:${index}` }))
      .filter(({ key }) => !isAcknowledged(state, key) && !state.ended)
      .map(({ key }) => {
        const living = minions(state).filter((player) => player.alive);
        const scarlet = living.find((player) => player.characterId === 'scarletwoman');
        return {
          key,
          title: 'The Imp killed itself',
          text: living.length ? 'A living Minion becomes the Imp. Choose who.' : 'There is no living Minion, so the Imp simply dies.',
          reasons: [
            ...(scarlet ? [`${scarlet.name} is the Scarlet Woman and becomes the Imp if 5 or more were alive.`] : []),
            ...(living.length ? ['Put the old Imp to sleep. Wake the new Imp: show the YOU ARE token, then the Imp token. They do not choose anyone tonight.'] : []),
          ],
          tone: 'warning',
          actions: [
            ...living.map((minion) => ({
              label: `${minion.name} becomes the Imp`,
              events: [
                { type: 'character' as const, seat: minion.seat, characterId: 'imp' },
                ...(state.phase.kind === 'night' ? [{ type: 'flag' as const, seat: minion.seat, key: 'becameDemonOnNight', value: state.phase.number }] : []),
                { type: 'acknowledge' as const, key },
              ],
              tone: (minion === scarlet ? 'primary' : 'normal') as 'primary' | 'normal',
            })),
            { label: 'Not now', events: [{ type: 'acknowledge' as const, key }] },
          ],
        };
      }),
};

