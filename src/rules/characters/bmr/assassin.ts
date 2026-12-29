// Assassin: once per game, at night, chooses a player who dies even if they could not.
import { killFinding } from '../helpers';
import type { CharacterModule } from '../types';

export const assassinModule: CharacterModule = {
  id: 'assassin',
  night: {
    input: () => ({ kind: 'players', count: 1, minimum: 0, allowSelf: true, livingOnly: false, prompt: "Their choice: click the player they kill, or leave it empty if they don't use their ability." }),
    findings: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined) return [];
      if (context.impaired) return [{ key: 'assassin', headline: 'The Assassin is drunk or poisoned: nobody dies, and the ability is used.', reasons: [], actions: [], tone: 'info' }];
      return [killFinding(context.state, target, 'ability', 'assassin', 'The Assassin ignores protection: ', { ignoresProtection: true })];
    },
    pendingKills: (context) => {
      const target = context.choice.players?.[0];
      return target !== undefined && !context.impaired ? [{ seat: target, cause: 'ability', sourceCharacterId: 'assassin', ignoresProtection: true }] : [];
    },
    resolve: (context) => (context.actor && context.choice.players?.length ? [{ type: 'ability-used', seat: context.actor.seat, used: true }] : []),
  },
};
