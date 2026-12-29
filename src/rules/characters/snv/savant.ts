// Savant: each day may visit the Storyteller to learn 2 things in private: 1 true, 1 false.
import type { Choice } from '../../types';
import type { CharacterModule, Finding } from '../types';

/** "“A” (true); “B” (false)" for the day log. */
function describeStatements(choice: Choice): string {
  return (choice.statements ?? []).filter((statement) => statement.text.trim())
    .map((statement) => `“${statement.text.trim()}” (${statement.isTrue ? 'true' : 'false'})`).join('; ');
}

/** A reminder when the ticks don't show one true and one false, which is only right for a drunk or poisoned Savant. */
function tickNote(choice: Choice): Finding {
  const trueCount = (choice.statements ?? []).filter((statement) => statement.text.trim() && statement.isTrue).length;
  const oneEach = trueCount === 1;
  return {
    key: 'savant',
    headline: oneEach ? 'One true and one false.' : `${trueCount === 0 ? 'Neither' : 'Both'} marked true.`,
    reasons: oneEach ? [] : ['That is only right if the Savant is drunk or poisoned. Storyteller decides.'],
    actions: [],
    tone: oneEach ? 'info' : 'warning',
  };
}

export const savantModule: CharacterModule = {
  id: 'savant',
  dayAction: {
    label: 'Savant statements',
    input: { kind: 'statements', count: 2, prompt: 'What you told them. Tick the one that is true.' },
    describe: (_state, _actor, choice) => ({ result: describeStatements(choice), findings: [tickNote(choice)] }),
  },
};
