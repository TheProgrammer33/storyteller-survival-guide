// The generic module: inputs guessed from the official reminder and ability wording (spec section 11).
import { findRole } from '../../official/roles';
import type { InputSpec, StepContext } from './types';

const numberWords: Record<string, number> = { two: 2, three: 3, '2': 2, '3': 3 };

/** Guesses what to ask for from an ability's reminder and ability text. */
export function guessInput(context: StepContext): InputSpec | null {
  const characterId = context.step.actingAs;
  if (!characterId) return null;
  const role = findRole(characterId);
  const text = `${context.step.reminder} ${role?.ability ?? ''}`.toLowerCase();
  const multiple = /(?:choose|chooses|point to|points to)\s+(two|three|2|3)\s+players/.exec(text);
  const wantsCharacter = /choose[s]? a (?:good |evil |not-in-play )?character|guess(?:es)? their character|character token they/.test(text);
  if (multiple?.[1]) {
    return { kind: 'players', count: numberWords[multiple[1]] ?? 2, allowSelf: true, livingOnly: false, prompt: 'Their choice: click the players they point to.' };
  }
  if (/(choose|chooses|point|points)[^.]*\bplayer/.test(text)) {
    if (wantsCharacter) {
      return { kind: 'players-and-character', count: 1, allowSelf: true, livingOnly: false, prompt: 'Record the player in the circle, then the character.' };
    }
    return { kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Their choice: click the player they point to.' };
  }
  if (wantsCharacter) return { kind: 'character', prompt: 'The character' };
  if (/\bnod\b|shake|yes|no\b/.test(text) && /head/.test(text)) return { kind: 'yes-no', prompt: 'Yes or no?' };
  return null;
}
