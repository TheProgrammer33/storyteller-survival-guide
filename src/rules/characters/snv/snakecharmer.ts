// Snake Charmer: each night, chooses an alive player; a chosen Demon swaps character and alignment, then is poisoned.
import { roleName } from '../../../official/roles';
import { playerAt, teamOf } from '../../status/players';
import type { CharacterModule } from '../types';

export const snakecharmerModule: CharacterModule = {
  id: 'snakecharmer',
  night: {
    instruction: () => 'Select the alive player they choose.',
    input: () => ({ kind: 'players', count: 1, allowSelf: false, livingOnly: true, prompt: 'Select the player they choose.' }),
    findings: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      const charmer = context.actor;
      if (!target || !charmer || teamOf(target) !== 'demon') return [];
      if (context.impaired) return [{ key: 'snake', headline: 'They chose the Demon, but the Snake Charmer is drunk or poisoned: nothing happens.', reasons: [], actions: [], tone: 'info' }];
      const demonId = target.characterId ?? '';
      return [{
        key: 'snake',
        headline: `${target.name} is the Demon: they swap.`,
        reasons: [`${charmer.name} becomes the evil ${roleName(demonId)}. ${target.name} becomes the good Snake Charmer and is poisoned for the rest of the game.`, 'Wake both to show their new characters.'],
        tone: 'warning',
        actions: [{
          label: 'Swap them',
          tone: 'primary',
          events: [
            { type: 'character', seat: charmer.seat, characterId: demonId, alignment: 'evil' },
            { type: 'character', seat: target.seat, characterId: 'snakecharmer', alignment: 'good' },
            { type: 'effect', effect: { id: `snake:${context.night}:${target.seat}`, kind: 'poisoned', target: target.seat, source: { seat: charmer.seat, characterId: 'snakecharmer' }, endsAt: null, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: 'Poisoned (swapped by the Snake Charmer)' } },
          ],
        }],
      }];
    },
  },
};
