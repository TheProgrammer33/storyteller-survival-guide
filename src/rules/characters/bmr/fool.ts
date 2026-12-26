// Fool: the first time they die, they don't.
import { abilityFails } from '../../status/impairment';
import type { CharacterModule } from '../types';

export const foolModule: CharacterModule = {
  id: 'fool',
  protection: (state, owner, target) => {
    if (owner.seat !== target.seat) return null;
    if (owner.flags.foolUsed) return { protects: false, kind: 'first-death', reason: `${owner.name} already used the Fool's escape.` };
    if (abilityFails(state, owner.seat)) return { protects: false, kind: 'first-death', reason: `${owner.name} is the Fool but drunk or poisoned.` };
    return { protects: true, kind: 'first-death', reason: `${owner.name} is the Fool: this first death does not happen. Mark the ability used.` };
  },
  statusNotes: (_state, owner) => (owner.flags.foolUsed ? ['Fool used'] : []),
};
