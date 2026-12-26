// Moonchild: when they learn they died, they publicly choose an alive player; if good, that player dies tonight.
import { abilityFails } from '../../status/impairment';
import { nameAt, playerAt } from '../../status/players';
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import { killFinding } from '../helpers';
import type { CharacterModule } from '../types';

export const moonchildModule: CharacterModule = {
  id: 'moonchild',
  reactions: (state, owner) =>
    indexedDeaths(state)
      .filter(({ death }) => death.seat === owner.seat)
      .map(({ index }) => `moonchild:${index}`)
      .filter((key) => !isAcknowledged(state, key))
      .map((key) => ({
        key,
        title: 'The Moonchild died',
        text: `When ${owner.name} learns they are dead, they publicly choose an alive player. Record it under Day abilities.`,
        reasons: ['If they choose a good player, that player dies tonight. It is not your job to prompt them.'],
        tone: 'warning',
        actions: [{ label: 'Noted', events: [{ type: 'acknowledge', key }] }],
      })),
  dayAction: {
    label: 'Moonchild choice',
    input: { kind: 'players', count: 1, allowSelf: false, livingOnly: true, prompt: 'Select the player the Moonchild chooses.' },
    describe: (state, actor, choice) => {
      const target = playerAt(state, choice.players?.[0] ?? -1);
      if (!target) return { result: '', findings: [] };
      return { result: target.name, findings: [{ key: 'moonchild', headline: target.alignment === 'good' ? `${target.name} is good and dies tonight.` : `${target.name} is evil: nothing happens.`, reasons: ['The death happens at the Moonchild step tonight.', ...(abilityFails(state, actor.seat) ? [`${actor.name} was drunk or poisoned when choosing; check again tonight.`] : [])], actions: [], tone: 'info' }] };
    },
  },
  night: {
    wakeCheck: (context) => {
      const choice = context.state.dayActions.filter((action) => action.kind === 'moonchild' && action.day === context.night - 1).pop();
      return choice ? { wakes: false, reason: '' } : { wakes: false, reason: 'No Moonchild choice today.' };
    },
    instruction: () => 'If the Moonchild chose a good player today, that player dies now. Do not wake the Moonchild.',
    input: () => null,
    findings: (context) => {
      const choice = context.state.dayActions.filter((action) => action.kind === 'moonchild' && action.day === context.night - 1).pop();
      const targetSeat = choice?.choice.players?.[0];
      const target = targetSeat === undefined ? undefined : playerAt(context.state, targetSeat);
      if (!target) return [];
      if (target.alignment !== 'good') return [{ key: 'moonchild', headline: `${nameAt(context.state, target.seat)} is evil: nobody dies.`, reasons: [], actions: [], tone: 'info' }];
      if (context.impaired) return [{ key: 'moonchild', headline: 'The Moonchild is drunk or poisoned now: nobody dies.', reasons: [], actions: [], tone: 'info' }];
      return [killFinding(context.state, target.seat, 'ability', 'moonchild', 'The Moonchild chose a good player: ')];
    },
  },
};
