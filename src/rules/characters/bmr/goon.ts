// Goon: the first player to choose them each night is drunk until dusk; the Goon takes their alignment.
// The rule itself lives in night/guide.ts because it reacts to any character's choice.
import type { CharacterModule } from '../types';

export const goonModule: CharacterModule = { id: 'goon' };
