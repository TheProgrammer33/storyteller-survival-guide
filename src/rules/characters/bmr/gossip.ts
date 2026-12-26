// Gossip: each day may make a public statement; tonight, if it was true, a player dies.
import { killFinding } from '../helpers';
import type { CharacterModule } from '../types';

export const gossipModule: CharacterModule = {
  id: 'gossip',
  night: {
    wakeCheck: () => ({ wakes: false, reason: '' }),
    instruction: () => "Was today's public statement true? If so, choose a player to die. Do not wake the Gossip.",
    input: () => ({ kind: 'players', count: 1, minimum: 0, allowSelf: true, livingOnly: true, prompt: 'If it was true, select the player who dies.', yesNoPrompt: 'Was it true?' }),
    findings: (context) => {
      const target = context.choice.players?.[0];
      if (context.choice.yesNo === false) return [{ key: 'gossip', headline: 'The statement was false: nobody dies from the Gossip.', reasons: [], actions: [], tone: 'info' }];
      if (context.choice.yesNo !== true || target === undefined) return [];
      return [killFinding(context.state, target, 'ability', 'gossip', 'The statement was true: ')];
    },
    pendingKills: (context) => {
      const target = context.choice.players?.[0];
      return context.choice.yesNo === true && target !== undefined ? [{ seat: target, cause: 'ability', sourceCharacterId: 'gossip' }] : [];
    },
    result: (context) => (context.choice.yesNo === undefined ? '' : context.choice.yesNo ? 'True' : 'False'),
  },
};
