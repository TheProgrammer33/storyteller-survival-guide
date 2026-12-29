// Slayer: once per game, by day, publicly chooses a player: if they are the Demon, they die.
import { abilityFails } from '../../status/impairment';
import { playerAt, teamOf } from '../../status/players';
import { killFinding } from '../helpers';
import type { CharacterModule } from '../types';

export const slayerModule: CharacterModule = {
  id: 'slayer',
  dayAction: {
    label: 'Slayer shot',
    input: { kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Their choice: click the player they shoot.' },
    describe: (state, actor, choice) => {
      const target = playerAt(state, choice.players?.[0] ?? -1);
      if (!target) return { result: '', findings: [] };
      if (actor.abilityUsed) return { result: `${target.name}: nothing (already used)`, findings: [] };
      if (abilityFails(state, actor.seat)) {
        return { result: `${target.name}: nothing`, findings: [{ key: 'slayer', headline: 'Nothing happens.', reasons: [`${actor.name} is drunk, poisoned or not the real Slayer. The ability is still used up.`], actions: [], tone: 'info' }] };
      }
      const isDemon = target.characterId !== null && teamOf(target) === 'demon';
      const recluse = target.characterId === 'recluse';
      if (!isDemon && !recluse) return { result: `${target.name}: nothing`, findings: [{ key: 'slayer', headline: 'Nothing happens.', reasons: [`${target.name} is not the Demon.`], actions: [], tone: 'info' }] };
      const finding = killFinding(state, target.seat, 'ability', 'slayer', recluse ? 'The Recluse may register as the Demon. If you choose so, ' : 'The Slayer chose the Demon: ');
      return { result: target.name, findings: [finding] };
    },
  },
};
