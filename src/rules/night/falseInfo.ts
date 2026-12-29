// Works out whether the information the owner entered on a step differs from the truth, so the "I showed false
// information" tick fills itself in (spec section 8, information characters; the Mathematician counts these).
import { roleName } from '../../official/roles';
import type { InfoAnswer, InputSpec } from '../characters/types';
import type { Choice } from '../types';

/** True when the entered number, yes/no or character differs from the true answer; null when the site can't tell. */
export function enteredIsFalse(info: InfoAnswer, input: InputSpec | null, choice: Choice): boolean | null {
  if (info.enteredIsFalse !== undefined) return info.enteredIsFalse;
  const truth = info.trueAnswer.trim();
  if (input?.kind === 'number' && /^\d+$/.test(truth) && choice.number !== undefined) return choice.number !== Number(truth);
  const asksYesNo = input?.kind === 'yes-no' || (input?.kind === 'players' && Boolean(input.yesNoPrompt));
  const yesNoTruth = /^(Yes|No)\b/.exec(truth)?.[1];
  if (asksYesNo && yesNoTruth && choice.yesNo !== undefined) return choice.yesNo !== (yesNoTruth === 'Yes');
  if (input?.kind === 'character' && choice.characterId) return roleName(choice.characterId) !== truth;
  return null;
}
