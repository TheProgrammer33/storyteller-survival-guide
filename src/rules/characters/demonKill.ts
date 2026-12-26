// The usual Demon night: choose players who die, unless something protects them.
import { roleName } from '../../official/roles';
import { chosenNames, killFinding } from './helpers';
import { exorcistChose } from './exorcism';
import type { Finding, NightBehaviour, PendingKill, StepContext } from './types';

/** A Demon that kills `killCount` players each night after the first. */
export function demonKillBehaviour(characterId: string, killCount: number): NightBehaviour {
  return {
    wakeCheck: (context) => {
      if (!context.actor) return null;
      if (!context.actor.alive && !context.actor.apparentlyDead) return { wakes: false, reason: `${context.actor.name} is dead.` };
      const exorcist = exorcistChose(context.state, context.actor.seat, context.night);
      if (exorcist) return { wakes: false, reason: `The Exorcist (${exorcist}) chose ${context.actor.name}: do not wake them tonight. Tell them who the Exorcist is.` };
      return null;
    },
    instruction: () => (killCount === 1 ? 'Select the player they kill.' : `Select the ${killCount} players they kill.`),
    input: () => ({ kind: 'players', count: killCount, allowSelf: true, livingOnly: false, prompt: killCount === 1 ? 'Select the player they kill.' : `Select the ${killCount} players they kill.` }),
    findings: (context) => demonKillFindings(context, characterId),
    pendingKills: (context) => (context.impaired ? [] : (context.choice.players ?? []).map((seat): PendingKill => ({ seat, cause: 'demon', sourceCharacterId: characterId }))),
    result: (context) => chosenNames(context.state, context.choice.players),
  };
}

/** Death findings for the chosen players, or why nobody dies. */
export function demonKillFindings(context: StepContext, characterId: string): Finding[] {
  const chosen = context.choice.players ?? [];
  if (!chosen.length) return [];
  if (context.impaired) {
    return [{ key: `${characterId}:impaired`, headline: 'Nobody dies from this attack.', reasons: [`The ${roleName(characterId)} is drunk or poisoned, so the attack does nothing.`], actions: [], tone: 'info' }];
  }
  return chosen.map((seat) => killFinding(context.state, seat, 'demon', characterId, ''));
}
