// Shared logic for the Washerwoman, Librarian and Investigator: show 1 of 2 players is a character.
import { findRole, roleName } from '../../../official/roles';
import type { Team } from '../../../official/schemas';
import { setupDetailsFor } from '../../state/gameSetup';
import { nameAt, teamOf } from '../../status/players';
import { registrationNotes } from '../../status/registration';
import { infoAnswer } from '../helpers';
import type { CharacterModule, StepContext } from '../types';
import { joinNames } from '../../../utils/text';

/** A "1 of 2 players is a particular [team]" first-night character. */
export function firstNightPairModule(characterId: string, team: Team, allowsZero: boolean): CharacterModule {
  return {
    id: characterId,
    night: {
      instruction: () => `Show the character token, then point to 2 players.`,
      input: () => ({
        kind: 'players-and-character',
        count: 2,
        allowSelf: false,
        livingOnly: false,
        prompt: allowsZero ? 'Select the 2 players and the character shown, or leave empty for zero.' : 'Select the 2 players and the character shown.',
      }),
      trueAnswer: (context: StepContext) => {
        const details = setupDetailsFor(context.state, characterId);
        const candidates = context.state.players.filter(
          (player) => player.seat !== context.actor?.seat && teamOf(player) === team,
        );
        const reasons = registrationNotes(context.state, context.state.players);
        if (details?.shows) {
          const seats = details.betweenSeats?.map((seat) => nameAt(context.state, seat)) ?? [];
          const between = seats.length ? ` between ${joinNames(seats)}` : '';
          return infoAnswer(context, `Planned at setup: ${roleName(details.shows)}${between}.`, reasons);
        }
        if (candidates.length === 0) {
          return infoAnswer(context, allowsZero ? `No ${team}s are in play: show zero.` : `No ${team} is in play.`, reasons);
        }
        const options = candidates.map((player) => `${player.name} is the ${roleName(player.characterId ?? '')}`);
        return infoAnswer(context, `True options: ${options.join('; ')}. Pick one, plus any other player.`, reasons);
      },
      result: (context) => {
        const shown = context.choice.characterId ? roleName(context.choice.characterId) : allowsZero ? 'Zero' : '';
        const names = (context.choice.players ?? []).map((seat) => nameAt(context.state, seat));
        return names.length ? `${shown}: ${joinNames(names)}` : shown;
      },
      showCards: (context) => (context.choice.characterId ? [{ kind: 'this-player-is', characterId: context.choice.characterId }] : []),
    },
  };
}

/** True if a role belongs to the team (for filters in the character picker). */
export function isOnTeam(characterId: string, team: Team): boolean {
  return findRole(characterId)?.team === team;
}
