// Klutz: when they learn they died, they publicly choose an alive player; if evil, their team loses.
import { playerAt } from '../../status/players';
import { abilityFails } from '../../status/impairment';
import type { CharacterModule } from '../types';

export const klutzModule: CharacterModule = {
  id: 'klutz',
  dayAction: {
    label: 'Klutz choice',
    input: { kind: 'players', count: 1, allowSelf: false, livingOnly: true, prompt: 'Their choice: click the player the Klutz chooses.' },
    describe: (state, actor, choice) => {
      const target = playerAt(state, choice.players?.[0] ?? -1);
      if (!target) return { result: '', findings: [] };
      if (target.alignment !== 'evil' || abilityFails(state, actor.seat)) {
        return { result: target.name, findings: [{ key: 'klutz', headline: 'Nothing happens.', reasons: [target.alignment !== 'evil' ? `${target.name} is good.` : 'The Klutz is drunk or poisoned.'], actions: [], tone: 'info' }] };
      }
      return { result: target.name, findings: [{ key: 'klutz', headline: `${target.name} is evil: good loses.`, reasons: [], tone: 'death', actions: [{ label: 'Evil wins', tone: 'danger', events: [{ type: 'game-end', winner: 'evil', reason: 'The Klutz chose an evil player.' }] }] }] };
    },
  },
};
