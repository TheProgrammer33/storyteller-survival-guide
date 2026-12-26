// Soldier: safe from the Demon.
import { abilityFails } from '../../status/impairment';
import type { CharacterModule } from '../types';

export const soldierModule: CharacterModule = {
  id: 'soldier',
  protection: (state, owner, target, cause) => {
    if (owner.seat !== target.seat || cause !== 'demon') return null;
    if (abilityFails(state, owner.seat)) return { protects: false, kind: 'safe-from-demon', reason: `${owner.name} is the Soldier but drunk or poisoned, so is not safe.` };
    return { protects: true, kind: 'safe-from-demon', reason: `${owner.name} is the Soldier: safe from the Demon (not from other deaths).` };
  },
};
