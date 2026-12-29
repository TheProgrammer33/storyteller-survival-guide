// Spy: sees the Grimoire each night; may register as good, Townsfolk or Outsider.
import type { CharacterModule } from '../types';

export const spyModule: CharacterModule = {
  id: 'spy',
  night: {
    input: () => null,
  },
};
