// The usual Demon night: choose players who die, unless something protects them.
import { findRole, roleName } from '../../official/roles';
import type { GameState, PlayerState } from '../types';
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
      if (becameDemonTonight(context.actor, context.night)) {
        return { wakes: false, reason: `${context.actor.name} became the ${roleName(characterId)} tonight, after the Demon had already chosen. They choose from tomorrow night.` };
      }
      return null;
    },
    input: () => ({ kind: 'players', count: killCount, allowSelf: true, livingOnly: false, prompt: killCount === 1 ? 'Their choice: click the player they kill.' : `Select the ${killCount} players they kill.` }),
    findings: (context) => demonKillFindings(context, characterId),
    pendingKills: (context) => (context.impaired ? [] : (context.choice.players ?? []).map((seat): PendingKill => ({ seat, cause: 'demon', sourceCharacterId: characterId }))),
    result: (context) => chosenNames(context.state, context.choice.players),
  };
}

/** True when a Demon's ability passed to this player tonight (the Imp's star-pass, the Fang Gu's jump). */
export function becameDemonTonight(player: PlayerState, night: number): boolean {
  return player.flags.becameDemonOnNight === night;
}

/** Other Demons that already chose players tonight, as "Jon (Imp) chose Ann". */
export function otherDemonChoicesTonight(state: GameState, night: number, seat: number | null): string[] {
  return Object.values(state.steps).flatMap((record) => {
    const [nightPart, entryId, seatPart] = record.stepKey.split(':');
    const chooser = state.players.find((player) => player.seat === Number(seatPart));
    const chosen = record.choice.players ?? [];
    if (nightPart !== `n${night}` || record.status !== 'done' || !entryId || !chooser || chooser.seat === seat || !chosen.length) return [];
    if (findRole(entryId)?.team !== 'demon') return [];
    const names = chosen.map((chosenSeat) => state.players.find((player) => player.seat === chosenSeat)?.name ?? '?');
    return [`${chooser.name} (${roleName(entryId)}) chose ${names.join(' and ')}`];
  });
}

/** Death findings for the chosen players, or why nobody dies, with a warning if another Demon already chose tonight. */
export function demonKillFindings(context: StepContext, characterId: string): Finding[] {
  const chosen = context.choice.players ?? [];
  if (!chosen.length) return [];
  const earlier = otherDemonChoicesTonight(context.state, context.night, context.actor?.seat ?? null);
  const warning: Finding[] = earlier.length ? [{
    key: `${characterId}:second-demon`,
    headline: 'Another Demon has already chosen tonight.',
    reasons: [`${earlier.join('; ')}.`, 'Usually only one Demon kills each night. Check this is right (a Pit-Hag can make a second Demon). Storyteller decides.'],
    actions: [],
    tone: 'warning',
  }] : [];
  if (context.impaired) {
    return [...warning, { key: `${characterId}:impaired`, headline: 'Nobody dies from this attack.', reasons: [`The ${roleName(characterId)} is drunk or poisoned, so the attack does nothing.`], actions: [], tone: 'info' }];
  }
  return [...warning, ...chosen.map((seat) => killFinding(context.state, seat, 'demon', characterId, ''))];
}
