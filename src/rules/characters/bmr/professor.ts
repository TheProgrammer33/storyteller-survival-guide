// Professor: once per game, at night, chooses a dead player: a Townsfolk is resurrected.
import { roleName } from '../../../official/roles';
import { playerAt, teamOf } from '../../status/players';
import type { CharacterModule } from '../types';

export const professorModule: CharacterModule = {
  id: 'professor',
  night: {
    instruction: () => 'Ask if they use their ability. If so, select the dead player they choose.',
    input: () => ({ kind: 'players', count: 1, minimum: 0, allowSelf: false, livingOnly: false, prompt: 'Select the dead player (or none).' }),
    findings: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      if (!target) return [];
      if (target.alive) return [{ key: 'professor', headline: `${target.name} is alive. Ask them to choose a dead player.`, reasons: [], actions: [], tone: 'warning' }];
      const townsfolk = teamOf(target) === 'townsfolk';
      if (!townsfolk || context.impaired) {
        return [{ key: 'professor', headline: 'Nothing happens, and the ability is used.', reasons: [context.impaired ? 'The Professor is drunk or poisoned.' : `${target.name} is the ${roleName(target.characterId ?? '')}, not a Townsfolk.`], actions: [], tone: 'info' }];
      }
      return [{
        key: 'professor',
        headline: `${target.name} comes back to life.`,
        reasons: ['They regain their ability, even a once-per-game one. A "you start knowing" ability wakes again after the Professor.'],
        actions: [{ label: `Bring ${target.name} back`, events: [{ type: 'revive', seat: target.seat, reason: 'Professor' }, { type: 'ability-used', seat: target.seat, used: false }], tone: 'primary' }],
        tone: 'warning',
      }];
    },
    resolve: (context) => (context.actor && context.choice.players?.length ? [{ type: 'ability-used', seat: context.actor.seat, used: true }] : []),
  },
};
