// Innkeeper: each night after the first, 2 players can't die tonight, and 1 of them is drunk until dusk.
import { chosenNames, effectFrom } from '../helpers';
import { nameAt } from '../../status/players';
import type { CharacterModule } from '../types';
import { joinNames } from '../../../utils/text';

export const innkeeperModule: CharacterModule = {
  id: 'innkeeper',
  night: {
    instruction: () => 'Select the 2 players they protect, then which one is drunk.',
    input: () => ({
      kind: 'players', count: 2, allowSelf: true, livingOnly: false, prompt: 'Select the 2 players they protect.',
      pickOne: { prompt: 'Which one is drunk until dusk?' },
    }),
    resolve: (context) => {
      const chosen = context.choice.players ?? [];
      const events = chosen.map((seat) => ({
        type: 'effect' as const,
        effect: effectFrom(context, 'cannot-die', seat, "Can't die tonight", { endsAt: { at: 'dawn', number: context.night } }),
      }));
      const drunkSeat = context.choice.number;
      if (drunkSeat !== undefined && chosen.includes(drunkSeat)) {
        events.push({ type: 'effect', effect: effectFrom(context, 'drunk', drunkSeat, 'Drunk until dusk', { pausesWhileSourceImpaired: false, endsOnSourceDeath: false }) });
      }
      return events;
    },
    result: (context) => {
      const drunkSeat = context.choice.number;
      const names = chosenNames(context.state, context.choice.players);
      return drunkSeat !== undefined ? `${names} (${nameAt(context.state, drunkSeat)} drunk)` : names;
    },
  },
  protection: (state, owner, target) => {
    if (state.phase.kind !== 'night') return null;
    const record = state.steps[`n${state.phase.number}:innkeeper:${owner.seat}`];
    const chosen = record?.choice.players ?? [];
    if (!record || chosen.includes(target.seat)) return null;
    return { protects: false, kind: 'cannot-die', reason: `The Innkeeper (${owner.name}) protected ${joinNames(chosen.map((seat) => nameAt(state, seat)))}, not ${target.name}.` };
  },
};
