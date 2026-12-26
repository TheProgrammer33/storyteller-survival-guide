// Devil's Advocate: each night, chooses a living player (not last night's) who survives execution tomorrow.
import { chosenNames, effectFrom, lastChoiceBefore } from '../helpers';
import { abilityFails } from '../../status/impairment';
import type { CharacterModule } from '../types';

export const devilsadvocateModule: CharacterModule = {
  id: 'devilsadvocate',
  night: {
    instruction: () => 'Select the living player they protect from execution tomorrow.',
    input: () => ({ kind: 'players', count: 1, allowSelf: true, livingOnly: true, prompt: 'Select the player they choose.' }),
    findings: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined || !context.actor) return [];
      const previous = lastChoiceBefore(context.state, 'devilsadvocate', context.actor.seat, context.night);
      if (previous?.night === context.night - 1 && previous.record.choice.players?.[0] === target) {
        return [{ key: 'da:repeat', headline: 'Same player as last night.', reasons: ["The Devil's Advocate must choose a different player to last night. Ask them to choose again."], actions: [], tone: 'warning' }];
      }
      return [];
    },
    resolve: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined) return [];
      return [{ type: 'effect', effect: effectFrom(context, 'survives-execution', target, 'Survives execution') }];
    },
    result: (context) => {
      const target = context.choice.players?.[0];
      return target !== undefined && target === context.actor?.seat ? 'Themself' : chosenNames(context.state, context.choice.players);
    },
  },
  statusNotes: (state, owner) => (abilityFails(state, owner.seat) ? ['Ability not working'] : []),
};
