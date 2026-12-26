// Virgin: the first time they are nominated, a Townsfolk nominator is executed immediately.
import type { CharacterModule } from '../types';

export const virginModule: CharacterModule = {
  id: 'virgin',
  statusNotes: (_state, owner) => (owner.abilityUsed ? ['Ability used'] : []),
};
