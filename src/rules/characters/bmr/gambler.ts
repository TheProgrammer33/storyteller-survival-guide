// Gambler: each night after the first, guesses a player's character; dies if wrong.
import { roleName } from '../../../official/roles';
import { killFinding } from '../helpers';
import { playerAt } from '../../status/players';
import type { CharacterModule } from '../types';

export const gamblerModule: CharacterModule = {
  id: 'gambler',
  night: {
    instruction: () => 'Select the player they choose, then the character they guess.',
    input: () => ({ kind: 'players-and-character', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player, then the guessed character.' }),
    findings: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      const guess = context.choice.characterId;
      if (!target || !guess || !context.actor) return [];
      const correct = target.characterId === guess;
      if (correct) return [{ key: 'gambler', headline: 'Correct guess: nothing happens.', reasons: [`${target.name} is the ${roleName(guess)}.`], actions: [], tone: 'info' }];
      if (context.impaired) return [{ key: 'gambler', headline: 'Wrong guess, but the Gambler is drunk or poisoned: they do not die.', reasons: [], actions: [], tone: 'info' }];
      const registration = target.characterId === 'recluse' || target.characterId === 'spy' ? ' The Recluse or Spy may register as the guessed character: you choose.' : '';
      const finding = killFinding(context.state, context.actor.seat, 'ability', 'gambler', `Wrong guess (${target.name} is not the ${roleName(guess)}): `);
      return [{ ...finding, reasons: [...finding.reasons, ...(registration ? [registration.trim()] : [])] }];
    },
    pendingKills: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      if (!target || !context.actor || context.impaired || target.characterId === context.choice.characterId) return [];
      return [{ seat: context.actor.seat, cause: 'ability', sourceCharacterId: 'gambler' }];
    },
  },
};
