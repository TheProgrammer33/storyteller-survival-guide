// Saint: if they die by execution, their team loses.
import { abilityFails } from '../../status/impairment';
import { deathsOfCharacter, isAcknowledged } from '../deathPrompts';
import type { CharacterModule } from '../types';

export const saintModule: CharacterModule = {
  id: 'saint',
  reactions: (state, owner) =>
    deathsOfCharacter(state, 'saint')
      .filter(({ death }) => death.seat === owner.seat && death.cause === 'execution')
      .map(({ index }) => ({ key: `saint:${index}`, index }))
      .filter(({ key }) => !isAcknowledged(state, key) && !state.ended)
      .map(({ key }) => {
        const failed = abilityFails(state, owner.seat);
        return {
          key,
          title: 'The Saint was executed',
          text: failed ? `${owner.name} was drunk or poisoned, so the game goes on.` : `${owner.name} died by execution. Good loses.`,
          reasons: failed ? ['A drunk or poisoned Saint has no ability.'] : ['Saint: "If you die by execution, your team loses."'],
          tone: failed ? 'info' : 'death',
          actions: failed
            ? [{ label: 'OK', events: [{ type: 'acknowledge', key }] }]
            : [
                { label: 'Evil wins', events: [{ type: 'game-end', winner: 'evil', reason: 'The Saint was executed.' }, { type: 'acknowledge', key }], tone: 'danger' },
                { label: 'Not now', events: [{ type: 'acknowledge', key }] },
              ],
        };
      }),
};
