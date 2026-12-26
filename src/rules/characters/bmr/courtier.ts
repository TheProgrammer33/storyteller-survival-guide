// Courtier: once per game, chooses a character, who is drunk for 3 nights and 3 days.
import { roleName } from '../../../official/roles';
import { effectFrom } from '../helpers';
import { playersWith } from '../../status/players';
import type { CharacterModule } from '../types';

export const courtierModule: CharacterModule = {
  id: 'courtier',
  night: {
    instruction: () => 'Ask if they use their ability. If so, choose the character they make drunk.',
    input: () => ({ kind: 'character', prompt: 'Character chosen (leave empty if not used tonight)' }),
    findings: (context) => {
      const characterId = context.choice.characterId;
      if (!characterId) return [];
      const targets = playersWith(context.state, characterId);
      return [{
        key: 'courtier',
        headline: targets.length ? `${targets.map((player) => player.name).join(', ')} (${roleName(characterId)}) is drunk for 3 nights and 3 days.` : `The ${roleName(characterId)} is not in play: nothing happens.`,
        reasons: ['If the Courtier becomes drunk, poisoned or dies, the drunkenness pauses.'],
        actions: [],
        tone: 'info',
      }];
    },
    resolve: (context) => {
      const characterId = context.choice.characterId;
      if (!characterId || !context.actor) return [];
      const effects = playersWith(context.state, characterId).map((player) => ({
        type: 'effect' as const,
        effect: effectFrom(context, 'drunk', player.seat, 'Drunk for 3 nights and 3 days', { endsAt: { at: 'dusk', number: context.night + 2 } }),
      }));
      return [...effects, { type: 'ability-used', seat: context.actor.seat, used: true }];
    },
  },
};
