// Artist: once per game, by day, privately asks the Storyteller any yes/no question.
import type { CharacterModule } from '../types';

export const artistModule: CharacterModule = {
  id: 'artist',
  dayAction: {
    label: 'Artist question',
    input: { kind: 'text', prompt: 'Their question and your answer' },
    describe: (_state, _actor, choice) => ({ result: choice.text ?? '', findings: [{ key: 'artist', headline: 'Answer honestly: yes, no, or "I don\'t know".', reasons: ['If the Artist is drunk or poisoned, the answer may be false.'], actions: [], tone: 'info' }] }),
  },
};
