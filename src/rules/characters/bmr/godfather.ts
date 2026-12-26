// Godfather: starts knowing which Outsiders are in play; if one died today, chooses a player tonight who dies.
import { roleName } from '../../../official/roles';
import { playerAt, teamOf } from '../../status/players';
import { deathsDuring } from '../../status/timeline';
import { infoAnswer, killFinding } from '../helpers';
import type { CharacterModule } from '../types';
import type { GameState } from '../../types';

function outsiderDiedToday(state: GameState, day: number): boolean {
  return deathsDuring(state, 'day', day).some((death) => teamOf(playerAt(state, death.seat) ?? state.players[0]!) === 'outsider');
}

export const godfatherModule: CharacterModule = {
  id: 'godfather',
  night: {
    wakeCheck: (context) => {
      if (context.isFirstNight) return null;
      if (context.actor && !context.actor.alive) return { wakes: false, reason: `${context.actor.name} is dead.` };
      return outsiderDiedToday(context.state, context.night - 1) ? null : { wakes: false, reason: 'No Outsider died today, so the Godfather does not kill tonight.' };
    },
    instruction: (context) => (context.isFirstNight ? 'Show the character tokens of all in-play Outsiders.' : 'An Outsider died today. Select the player they kill.'),
    input: (context) => (context.isFirstNight ? null : { kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player they kill.' }),
    trueAnswer: (context) => {
      if (!context.isFirstNight) return null;
      const outsiders = context.state.players.filter((player) => teamOf(player) === 'outsider');
      return infoAnswer(context, outsiders.length ? outsiders.map((player) => roleName(player.characterId ?? '')).join(', ') : 'No Outsiders are in play.');
    },
    findings: (context) => {
      const target = context.choice.players?.[0];
      if (context.isFirstNight || target === undefined || context.impaired) return [];
      return [killFinding(context.state, target, 'ability', 'godfather', '')];
    },
    pendingKills: (context) => {
      const target = context.choice.players?.[0];
      return !context.isFirstNight && target !== undefined && !context.impaired ? [{ seat: target, cause: 'ability', sourceCharacterId: 'godfather' }] : [];
    },
  },
};
