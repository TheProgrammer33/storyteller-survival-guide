// Lookups over the players in a game state: by seat, by character, living counts.
import { findRole, roleName } from '../../official/roles';
import type { Team } from '../../official/schemas';
import type { GameState, PlayerState } from '../types';

export function playerAt(state: GameState, seat: number): PlayerState | undefined {
  return state.players.find((player) => player.seat === seat);
}

export function nameAt(state: GameState, seat: number | null | undefined): string {
  if (seat === null || seat === undefined) return 'nobody';
  return playerAt(state, seat)?.name ?? `Seat ${seat + 1}`;
}

/** True if the player counts as dead for the rules (dead, or a Zombuul after its first "death"). */
export function registersDead(player: PlayerState): boolean {
  return !player.alive || player.apparentlyDead;
}

export function isLiving(player: PlayerState): boolean {
  return !registersDead(player);
}

export function livingPlayers(state: GameState): PlayerState[] {
  return state.players.filter(isLiving);
}

/** Living players, not counting Travellers (Scarlet Woman, Mayor and similar counts). */
export function livingNonTravellers(state: GameState): PlayerState[] {
  return state.players.filter((player) => isLiving(player) && !player.isTraveller);
}

/** The character the player wakes as: what they believe they are, or their real character. */
export function actingCharacter(player: PlayerState): string | null {
  return player.believedId ?? player.characterId;
}

/** The real team of the player's character. */
export function teamOf(player: PlayerState): Team | undefined {
  return player.characterId ? findRole(player.characterId)?.team : undefined;
}

/** Players whose real character is the given one. */
export function playersWith(state: GameState, characterId: string): PlayerState[] {
  return state.players.filter((player) => player.characterId === characterId);
}

/** The first player with the given real character. */
export function playerWith(state: GameState, characterId: string): PlayerState | undefined {
  return state.players.find((player) => player.characterId === characterId);
}

/** True if any player's real character is this one. */
export function isInPlay(state: GameState, characterId: string): boolean {
  return state.players.some((player) => player.characterId === characterId);
}

export function demons(state: GameState): PlayerState[] {
  return state.players.filter((player) => teamOf(player) === 'demon');
}

export function minions(state: GameState): PlayerState[] {
  return state.players.filter((player) => teamOf(player) === 'minion');
}

/** "Jon (Pukka)" for explanations. */
export function describePlayer(player: PlayerState): string {
  return player.characterId ? `${player.name} (${roleName(player.characterId)})` : player.name;
}
