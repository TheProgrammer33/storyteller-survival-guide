// Plain-language lines for the replay (spec section 14). Bookkeeping events return null and are skipped.
import { roleName } from '../official/roles';
import type { EngineEvent } from './events';
import { phaseTitle } from './phase';
import type { GameState } from './types';

function nameAt(state: GameState, seat: number | null): string {
  if (seat === null) return 'the Storyteller';
  return state.players.find((player) => player.seat === seat)?.name ?? `seat ${seat + 1}`;
}

/** Describes an event, using the state just before it for names. */
export function describeEvent(event: EngineEvent, before: GameState): string | null {
  switch (event.type) {
    case 'phase': return `${phaseTitle(event.phase)} begins.`;
    case 'step': {
      if (event.status === 'skipped') return null;
      // Keys look like n2:pukka:8 or n1:minioninfo.
      const [, entryId = event.stepKey, seat] = event.stepKey.split(':');
      const special: Record<string, string> = { dusk: 'Dusk', dawn: 'Dawn', minioninfo: 'Minion information', demoninfo: 'Demon information' };
      const who = seat !== undefined && /^\d+$/.test(seat) ? ` (${nameAt(before, Number(seat))})` : '';
      const base = (special[entryId] ?? roleName(entryId)) + who;
      return event.result ? `${base}: ${event.result}${event.shown && event.shown !== event.result ? ` (shown: ${event.shown})` : ''}` : null;
    }
    case 'death': return `${nameAt(before, event.seat)} died (${event.cause}${event.sourceCharacterId ? `, ${roleName(event.sourceCharacterId)}` : ''}).`;
    case 'survive': return `${nameAt(before, event.seat)} survived. ${event.reason}`.trim();
    case 'revive': return `${nameAt(before, event.seat)} came back to life.`;
    case 'effect': return event.effect.target === null ? `${event.effect.label}.` : `${nameAt(before, event.effect.target)}: ${event.effect.label}.`;
    case 'character': return `${nameAt(before, event.seat)} became the ${roleName(event.characterId)}.`;
    case 'alignment': return `${nameAt(before, event.seat)} became ${event.alignment}.`;
    case 'nomination': return `${nameAt(before, event.nominator)} nominated ${nameAt(before, event.nominee)}${event.isExile ? ' for exile' : ''}: ${event.voteCount} ${event.voteCount === 1 ? 'vote' : 'votes'}.`;
    case 'execution':
      if (event.seat === null) return 'Nobody was executed.';
      return event.died ? `${nameAt(before, event.seat)} was executed.` : `${nameAt(before, event.seat)} was executed but did not die.`;
    case 'day-action': return `${roleName(event.kind)}${event.seat !== null ? ` (${nameAt(before, event.seat)})` : ''}: ${event.result || 'used'}.`;
    case 'game-end': return `The game ended: ${event.winner ? `${event.winner} won` : 'no winner recorded'}. ${event.reason}`.trim();
    case 'game-reopen': return 'The game was reopened.';
    default: return null;
  }
}
