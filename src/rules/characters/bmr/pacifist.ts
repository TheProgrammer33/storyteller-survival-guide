// Pacifist: executed good players might not die.
import { abilityFails } from '../../status/impairment';
import type { CharacterModule } from '../types';

export const pacifistModule: CharacterModule = {
  id: 'pacifist',
  protection: (state, owner, target, cause) => {
    if (cause !== 'execution' || target.alignment !== 'good' || !owner.alive || abilityFails(state, owner.seat)) return null;
    return { protects: false, kind: 'storyteller-choice', reason: `Pacifist (${owner.name}): ${target.name} is good, so you may decide they survive the execution. Storyteller decides.` };
  },
};
