// Mathematician: each night, learns how many players' abilities worked abnormally since dawn due to another character.
import { abilityFails } from '../../status/impairment';
import { recordsForNight, infoAnswer } from '../helpers';
import { nameAt } from '../../status/players';
import type { CharacterModule } from '../types';

export const mathematicianModule: CharacterModule = {
  id: 'mathematician',
  night: {
    input: () => ({ kind: 'number', prompt: 'You show the number' }),
    trueAnswer: (context) => {
      const reasons: string[] = [];
      for (const record of recordsForNight(context.state, context.night)) {
        const seat = Number(record.stepKey.split(':')[2]);
        if (Number.isNaN(seat) || seat === context.actor?.seat) continue;
        if (record.falseInfo ?? (record.shown !== undefined && record.trueAnswer !== undefined && record.shown !== record.trueAnswer)) {
          reasons.push(`${nameAt(context.state, seat)} was shown false information tonight.`);
        } else if (record.status === 'done' && abilityFails(context.state, seat) && record.choice.players?.length) {
          reasons.push(`${nameAt(context.state, seat)} acted while drunk or poisoned; count it if their ability should have worked.`);
        }
      }
      for (const action of context.state.dayActions.filter((entry) => entry.day === context.night - 1 && entry.result.includes('nothing'))) {
        reasons.push(`Today: ${action.kind} did nothing (${action.result}). Count it if another character caused it.`);
      }
      return infoAnswer(context, `Suggested: ${reasons.length}. You enter the final number.`, reasons.length ? reasons : ['Nothing abnormal recorded since dawn.']);
    },
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
