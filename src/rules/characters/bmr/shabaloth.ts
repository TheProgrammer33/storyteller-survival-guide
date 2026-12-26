// Shabaloth: each night after the first, chooses 2 players who die; a player chosen last night might come back.
import { lastChoiceBefore } from '../helpers';
import { demonKillBehaviour, demonKillFindings } from '../demonKill';
import { playerAt } from '../../status/players';
import type { CharacterModule } from '../types';

const base = demonKillBehaviour('shabaloth', 2);

export const shabalothModule: CharacterModule = {
  id: 'shabaloth',
  night: {
    ...base,
    findings: (context) => {
      const findings = demonKillFindings(context, 'shabaloth');
      if (!context.actor) return findings;
      const previous = lastChoiceBefore(context.state, 'shabaloth', context.actor.seat, context.night);
      if (previous?.night !== context.night - 1) return findings;
      const deadChosen = (previous.record.choice.players ?? []).map((seat) => playerAt(context.state, seat)).filter((player) => player && !player.alive);
      if (deadChosen.length) {
        findings.unshift({
          key: 'shabaloth:regurgitate',
          headline: 'You may bring back one dead player the Shabaloth chose last night.',
          reasons: ['Storyteller decides. They regain their ability, even a used once-per-game one.'],
          actions: deadChosen.map((player) => ({ label: `Bring ${player!.name} back`, events: [{ type: 'revive' as const, seat: player!.seat, reason: 'Shabaloth' }, { type: 'ability-used' as const, seat: player!.seat, used: false }] })),
          tone: 'info',
        });
      }
      return findings;
    },
  },
};
