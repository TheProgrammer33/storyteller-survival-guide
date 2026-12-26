// Philosopher: once per game, chooses a good character and gains its ability; an in-play copy is drunk.
import { roleName } from '../../../official/roles';
import { effectFrom } from '../helpers';
import { playersWith } from '../../status/players';
import type { CharacterModule } from '../types';

export const philosopherModule: CharacterModule = {
  id: 'philosopher',
  night: {
    instruction: () => 'Ask if they use their ability. If so, choose the good character they gain.',
    input: () => ({ kind: 'character', prompt: 'Character chosen (leave empty if not used tonight)', goodOnly: true }),
    findings: (context) => {
      const characterId = context.choice.characterId;
      if (!characterId) return [];
      const holders = playersWith(context.state, characterId).filter((player) => player.seat !== context.actor?.seat);
      return [{
        key: 'philosopher',
        headline: `They gain the ${roleName(characterId)} ability.${holders.length ? ` ${holders.map((player) => player.name).join(', ')} is drunk.` : ''}`,
        reasons: ['If this ability works on the first night only, they use it tonight. The drunkenness ends if the Philosopher dies or is drunk or poisoned.'],
        actions: [],
        tone: 'info',
      }];
    },
    resolve: (context) => {
      const characterId = context.choice.characterId;
      if (!characterId || !context.actor) return [];
      return [
        { type: 'flag', seat: context.actor.seat, key: 'gainedAbility', value: characterId },
        { type: 'ability-used', seat: context.actor.seat, used: true },
        ...playersWith(context.state, characterId)
          .filter((player) => player.seat !== context.actor?.seat)
          .map((player) => ({ type: 'effect' as const, effect: effectFrom(context, 'drunk', player.seat, 'Drunk (Philosopher chose them)', { endsAt: null }) })),
      ];
    },
  },
};
