// Pit-Hag: each night after the first, turns a player into a character not in play. A new Demon makes deaths arbitrary.
import { findRole, roleName } from '../../../official/roles';
import { isInPlay, playerAt } from '../../status/players';
import type { CharacterModule } from '../types';

export const pithagModule: CharacterModule = {
  id: 'pithag',
  night: {
    instruction: () => 'Select the player and the character they become.',
    input: () => ({ kind: 'players-and-character', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player, then the new character.', notInPlay: true }),
    findings: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      const characterId = context.choice.characterId;
      if (!target || !characterId) return [];
      if (context.impaired) return [{ key: 'pithag', headline: 'The Pit-Hag is drunk or poisoned: nothing happens.', reasons: [], actions: [], tone: 'info' }];
      if (isInPlay(context.state, characterId)) return [{ key: 'pithag', headline: `The ${roleName(characterId)} is already in play: nothing happens.`, reasons: [], actions: [], tone: 'info' }];
      const makesDemon = findRole(characterId)?.team === 'demon';
      return [{
        key: 'pithag',
        headline: `${target.name} becomes the ${roleName(characterId)}.`,
        reasons: [
          'Their alignment stays the same. Wake them to show their new character.',
          ...(makesDemon ? ['A Demon was created: deaths tonight are up to you. Storyteller decides.'] : []),
        ],
        tone: makesDemon ? 'warning' : 'info',
        actions: [{ label: `Change ${target.name}`, tone: 'primary', events: [{ type: 'character', seat: target.seat, characterId }] }],
      }];
    },
  },
};
