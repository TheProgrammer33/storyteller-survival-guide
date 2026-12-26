// Fang Gu: kills each night after the first; the first Outsider it kills becomes an evil Fang Gu and the old one dies.
import { playerAt, teamOf } from '../../status/players';
import { checkDeath } from '../../status/protection';
import { demonKillBehaviour, demonKillFindings } from '../demonKill';
import type { CharacterModule } from '../types';

const base = demonKillBehaviour('fanggu', 1);

export const fangguModule: CharacterModule = {
  id: 'fanggu',
  night: {
    ...base,
    findings: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      const fangGu = context.actor;
      const alreadyJumped = context.state.players.some((player) => player.flags.fangGuJumped);
      if (!target || !fangGu || context.impaired || alreadyJumped || teamOf(target) !== 'outsider') return demonKillFindings(context, 'fanggu');
      if (!checkDeath(context.state, target.seat, 'demon').dies) return demonKillFindings(context, 'fanggu');
      return [{
        key: 'fanggu:jump',
        headline: `${target.name} is an Outsider: they become an evil Fang Gu, and ${fangGu.name} dies instead.`,
        reasons: ['This happens only once per game. Wake the new Fang Gu to show their character and alignment. They do not learn the Minions.'],
        tone: 'death',
        actions: [{
          label: 'Do the jump',
          tone: 'danger',
          events: [
            { type: 'character', seat: target.seat, characterId: 'fanggu', alignment: 'evil' },
            { type: 'flag', seat: target.seat, key: 'fangGuJumped', value: true },
            { type: 'death', seat: fangGu.seat, cause: 'ability', sourceCharacterId: 'fanggu' },
          ],
        }, { label: 'Kill the Outsider instead', events: [{ type: 'death', seat: target.seat, cause: 'demon', sourceCharacterId: 'fanggu' }] }],
      }];
    },
  },
};
