// Seating geometry: neighbors, living neighbors, nearest of a type, and distance around the circle.
import type { Team } from '../../official/schemas';
import type { GameState, PlayerState } from '../types';
import { isLiving, teamOf } from './players';

function orderedPlayers(state: GameState): PlayerState[] {
  return [...state.players].sort((first, second) => first.seat - second.seat);
}

/** The nearest player in each direction that matches `accept`, skipping the player themself. */
export function nearestMatching(
  state: GameState,
  seat: number,
  accept: (player: PlayerState) => boolean,
): { counterclockwise: PlayerState | undefined; clockwise: PlayerState | undefined } {
  const players = orderedPlayers(state);
  const startIndex = players.findIndex((player) => player.seat === seat);
  const search = (step: number): PlayerState | undefined => {
    for (let offset = 1; offset < players.length; offset += 1) {
      const candidate = players[(startIndex + step * offset + players.length * offset) % players.length];
      if (candidate && candidate.seat !== seat && accept(candidate)) return candidate;
    }
    return undefined;
  };
  return { counterclockwise: search(-1), clockwise: search(1) };
}

/**
 * The two neighbors. Only abilities that say "alive neighbors" skip dead players (spec section 11),
 * so callers state which they mean.
 */
export function neighbors(state: GameState, seat: number, livingOnly: boolean): PlayerState[] {
  const found = nearestMatching(state, seat, (player) => !livingOnly || isLiving(player));
  const result = [found.counterclockwise, found.clockwise].filter((player): player is PlayerState => Boolean(player));
  return result.length === 2 && result[0]?.seat === result[1]?.seat ? [result[0] as PlayerState] : result;
}

/** The nearest player of a team on each side, dead or alive (No Dashii, Vigormortis). */
export function nearestOfTeam(state: GameState, seat: number, team: Team): PlayerState[] {
  const found = nearestMatching(state, seat, (player) => teamOf(player) === team);
  const result = [found.counterclockwise, found.clockwise].filter((player): player is PlayerState => Boolean(player));
  return result.length === 2 && result[0]?.seat === result[1]?.seat ? [result[0] as PlayerState] : result;
}

/** Steps around the circle between two seats, the shorter way. */
export function seatDistance(state: GameState, fromSeat: number, toSeat: number): number {
  const count = state.players.length;
  const direct = Math.abs(fromSeat - toSeat);
  return Math.min(direct, count - direct);
}
