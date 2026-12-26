// Exorcist: each night after the first, chooses a player (not last night's); a chosen Demon does not wake.
import { chosenNames, lastChoiceBefore } from '../helpers';
import { playerAt, teamOf } from '../../status/players';
import type { CharacterModule } from '../types';

export const exorcistModule: CharacterModule = {
  id: 'exorcist',
  night: {
    instruction: () => 'Select the player they choose. If it is the Demon, wake the Demon to show who the Exorcist is.',
    input: () => ({ kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player they choose.' }),
    findings: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined || !context.actor) return [];
      const findings = [];
      const previous = lastChoiceBefore(context.state, 'exorcist', context.actor.seat, context.night);
      if (previous?.night === context.night - 1 && previous.record.choice.players?.[0] === target) {
        findings.push({ key: 'exorcist:repeat', headline: 'Same player as last night.', reasons: ['The Exorcist must choose a different player to last night. Ask them to choose again.'], actions: [], tone: 'warning' as const });
      }
      const chosen = playerAt(context.state, target);
      if (chosen && teamOf(chosen) === 'demon') {
        findings.push({
          key: 'exorcist:demon',
          headline: context.impaired ? 'They chose the Demon, but the Exorcist is drunk or poisoned.' : `${chosen.name} is the Demon: they do not wake tonight.`,
          reasons: context.impaired ? ['The Demon wakes and acts as normal.'] : ['Wake the Demon now and show them the Exorcist. Other Demon abilities, like the Pukka\'s poison, still work.'],
          actions: [],
          tone: 'warning' as const,
        });
      }
      return findings;
    },
    result: (context) => `${chosenNames(context.state, context.choice.players)}${context.impaired ? ' (no effect)' : ''}`,
  },
};
