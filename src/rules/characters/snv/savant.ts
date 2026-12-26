// Savant: each day may visit the Storyteller to learn 2 things in private: 1 true, 1 false.
import type { CharacterModule } from '../types';

export const savantModule: CharacterModule = {
  id: 'savant',
  dayAction: {
    label: 'Savant statements',
    input: { kind: 'text', prompt: 'The two statements (mark which is true)' },
    describe: (_state, _actor, choice) => ({ result: choice.text ?? '', findings: [{ key: 'savant', headline: 'One must be true and one false.', reasons: ['A drunk or poisoned Savant may get two true or two false statements.'], actions: [], tone: 'info' }] }),
  },
};
