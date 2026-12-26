// Mayor: may redirect a night death; wins with 3 alive and no execution.
import { abilityFails } from '../../status/impairment';
import type { CharacterModule } from '../types';

export const mayorModule: CharacterModule = {
  id: 'mayor',
  protection: (state, owner, target, cause) => {
    if (owner.seat !== target.seat || cause !== 'demon' || state.phase.kind !== 'night') return null;
    if (abilityFails(state, owner.seat)) return null;
    return {
      protects: false,
      kind: 'storyteller-choice',
      reason: `${owner.name} is the Mayor: you may choose that another player dies instead. Storyteller decides.`,
    };
  },
};
