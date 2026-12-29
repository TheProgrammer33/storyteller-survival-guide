// Lunatic: thinks they are a Demon; the real Demon learns who they are and who they choose.
import { roleName } from '../../../official/roles';
import { setupDetailsFor } from '../../state/gameSetup';
import { chosenNames } from '../helpers';
import { demons, nameAt } from '../../status/players';
import type { CharacterModule } from '../types';
import { joinNames } from '../../../utils/text';

export const lunaticModule: CharacterModule = {
  id: 'lunatic',
  night: {
    instruction: (context) => {
      const believed = context.actor?.believedId ? roleName(context.actor.believedId) : 'the Demon';
      return context.isFirstNight
        ? `Treat them as ${believed}: show their "Minions" and 3 bluffs. Then show the real Demon who the Lunatic is.`
        : `Let them act as ${believed}. Then wake the real Demon and show who the Lunatic chose.`;
    },
    input: (context) =>
      context.isFirstNight ? null : { kind: 'players', count: context.actor?.believedId === 'shabaloth' ? 2 : 1, minimum: 0, allowSelf: true, livingOnly: false, prompt: 'Their choice: click who they "attack".' },
    findings: (context) => {
      const details = setupDetailsFor(context.state, 'lunatic');
      const realDemon = demons(context.state).map((player) => player.name);
      const lines = [`Real Demon: ${joinNames(realDemon)}. Show them the Lunatic${context.isFirstNight ? '' : "'s choices"}.`];
      if (context.isFirstNight && details) {
        if (details.shownMinionSeats?.length) lines.push(`Shown as their Minions: ${joinNames(details.shownMinionSeats.map((seat) => nameAt(context.state, seat)))}.`);
        if (details.bluffs?.length) lines.push(`Their bluffs: ${details.bluffs.map(roleName).join(', ')}.`);
      }
      return [{ key: 'lunatic', headline: 'Their attacks do nothing.', reasons: lines, actions: [], tone: 'info' }];
    },
    showCards: (context) => {
      const details = setupDetailsFor(context.state, 'lunatic');
      if (!context.isFirstNight || !details) return [];
      const cards = [];
      if (context.actor?.believedId) cards.push({ kind: 'you-are' as const, characterId: context.actor.believedId });
      if (details.shownMinionSeats?.length) cards.push({ kind: 'minions' as const, seats: details.shownMinionSeats });
      if (details.bluffs?.length) cards.push({ kind: 'bluffs' as const, characterIds: details.bluffs });
      return cards;
    },
    result: (context) => chosenNames(context.state, context.choice.players),
  },
};
