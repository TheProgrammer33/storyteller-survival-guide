// Players who may register differently (Recluse, Spy), so the owner can be offered the choice.
import type { GameState, PlayerState } from '../types';
import { abilityFails } from './impairment';

/** Notes for any Recluse or Spy among the given players (spec section 11: give the owner the choice). */
export function registrationNotes(state: GameState, players: readonly PlayerState[]): string[] {
  const notes: string[] = [];
  for (const player of players) {
    if (player.characterId === 'recluse' && !abilityFails(state, player.seat)) {
      notes.push(`${player.name} is the Recluse and may register as evil, or as a Minion or Demon. You choose.`);
    }
    if (player.characterId === 'spy' && !abilityFails(state, player.seat)) {
      notes.push(`${player.name} is the Spy and may register as good, or as a Townsfolk or Outsider. You choose.`);
    }
  }
  return notes;
}

/** True if the player might register as evil (actually evil, or a working Recluse). */
export function mightRegisterEvil(state: GameState, player: PlayerState): boolean {
  return player.alignment === 'evil' || (player.characterId === 'recluse' && !abilityFails(state, player.seat));
}
