// Fang Gu: kills each night after the first; the first Outsider it kills becomes an evil Fang Gu and the old one dies.
import { playerAt, teamOf } from '../../status/players';
import { checkDeath } from '../../status/protection';
import { becameDemonTonight, demonKillBehaviour, demonKillFindings } from '../demonKill';
import type { CharacterModule, Finding, StepContext } from '../types';
import type { PlayerState } from '../../types';

const base = demonKillBehaviour('fanggu', 1);

/** The chosen player, if the jump to them has already been done tonight. */
function jumpedTo(context: StepContext): PlayerState | undefined {
  const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
  return target && target.characterId === 'fanggu' && becameDemonTonight(target, context.night) ? target : undefined;
}

function jumpOffer(context: StepContext, target: PlayerState, fangGu: PlayerState): Finding {
  return {
    key: 'fanggu:jump',
    headline: `${target.name} is an Outsider: they become an evil Fang Gu, and ${fangGu.name} dies instead.`,
    reasons: ['This happens only once per game.'],
    tone: 'death',
    actions: [{
      label: 'Do the jump',
      tone: 'danger',
      events: [
        { type: 'character', seat: target.seat, characterId: 'fanggu', alignment: 'evil' },
        { type: 'flag', seat: target.seat, key: 'fangGuJumped', value: true },
        { type: 'flag', seat: target.seat, key: 'becameDemonOnNight', value: context.night },
        { type: 'death', seat: fangGu.seat, cause: 'ability', sourceCharacterId: 'fanggu' },
      ],
    }, { label: 'Kill the Outsider instead', events: [{ type: 'death', seat: target.seat, cause: 'demon', sourceCharacterId: 'fanggu' }] }],
  };
}

function jumpDone(target: PlayerState, fangGu: PlayerState | undefined): Finding {
  return {
    key: 'fanggu:jumped',
    headline: `${target.name} is now the evil Fang Gu${fangGu ? `, and ${fangGu.name} died` : ''}.`,
    reasons: [
      `Put ${fangGu?.name ?? 'the old Fang Gu'} to sleep. Wake ${target.name}: show the YOU ARE token and the Fang Gu token, and give a thumbs-down.`,
      `${target.name} does not choose anyone tonight. They do not learn the Minions.`,
    ],
    tone: 'info',
    actions: [],
  };
}

export const fangguModule: CharacterModule = {
  id: 'fanggu',
  night: {
    ...base,
    findings: (context) => {
      const fangGu = context.actor;
      const jumped = jumpedTo(context);
      if (jumped) return [jumpDone(jumped, fangGu)];
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      const alreadyJumped = context.state.players.some((player) => player.flags.fangGuJumped);
      if (!target || !fangGu || context.impaired || alreadyJumped || teamOf(target) !== 'outsider') return demonKillFindings(context, 'fanggu');
      if (!checkDeath(context.state, target.seat, 'demon').dies) return demonKillFindings(context, 'fanggu');
      return [jumpOffer(context, target, fangGu)];
    },
    // After the jump the chosen Outsider is the new Fang Gu, not a death to confirm at Dawn.
    pendingKills: (context) => (jumpedTo(context) ? [] : base.pendingKills?.(context) ?? []),
    showCards: (context) => (jumpedTo(context) ? [{ kind: 'you-are', characterId: 'fanggu' }] : []),
  },
};
