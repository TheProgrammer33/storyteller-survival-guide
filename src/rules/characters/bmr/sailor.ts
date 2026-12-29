// Sailor: each night, chooses an alive player: either they or the Sailor is drunk until dusk. Can't die while sober.
import { abilityFails } from '../../status/impairment';
import { chosenNames, effectFrom } from '../helpers';
import { nameAt } from '../../status/players';
import type { CharacterModule } from '../types';

export const sailorModule: CharacterModule = {
  id: 'sailor',
  night: {
    input: () => ({
      kind: 'players', count: 1, allowSelf: true, livingOnly: true, prompt: 'Their choice: click the player they point to.',
      pickOne: { prompt: 'Your choice: who is drunk until dusk? (Usually a Townsfolk target; usually the Sailor if they chose an Outsider, Minion or Demon.)', includeSelf: true },
    }),
    resolve: (context) => {
      const drunkSeat = context.choice.number;
      if (drunkSeat === undefined) return [];
      return [{ type: 'effect', effect: effectFrom(context, 'drunk', drunkSeat, 'Drunk until dusk', { pausesWhileSourceImpaired: false, endsOnSourceDeath: false }) }];
    },
    result: (context) => {
      const drunkSeat = context.choice.number;
      const names = chosenNames(context.state, context.choice.players);
      return drunkSeat !== undefined ? `${names} (${nameAt(context.state, drunkSeat)} drunk)` : names;
    },
  },
  protection: (state, owner, target) => {
    if (owner.seat !== target.seat) return null;
    if (abilityFails(state, owner.seat)) return { protects: false, kind: 'cannot-die', reason: `${owner.name} is the Sailor but drunk, so can die.` };
    return { protects: true, kind: 'cannot-die', reason: `${owner.name} is the Sailor and sober, so can't die.` };
  },
};
