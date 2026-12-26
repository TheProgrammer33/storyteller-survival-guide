// The player count table (spec section 7). Travellers are extra and not counted.
import type { Team } from '../../official/schemas';

export type CountedTeam = Extract<Team, 'townsfolk' | 'outsider' | 'minion' | 'demon'>;
export type TeamCounts = Record<CountedTeam, number>;

const table: Record<number, TeamCounts> = {
  5: { townsfolk: 3, outsider: 0, minion: 1, demon: 1 },
  6: { townsfolk: 3, outsider: 1, minion: 1, demon: 1 },
  7: { townsfolk: 5, outsider: 0, minion: 1, demon: 1 },
  8: { townsfolk: 5, outsider: 1, minion: 1, demon: 1 },
  9: { townsfolk: 5, outsider: 2, minion: 1, demon: 1 },
  10: { townsfolk: 7, outsider: 0, minion: 2, demon: 1 },
  11: { townsfolk: 7, outsider: 1, minion: 2, demon: 1 },
  12: { townsfolk: 7, outsider: 2, minion: 2, demon: 1 },
  13: { townsfolk: 9, outsider: 0, minion: 3, demon: 1 },
  14: { townsfolk: 9, outsider: 1, minion: 3, demon: 1 },
  15: { townsfolk: 9, outsider: 2, minion: 3, demon: 1 },
};

export const countedTeams: CountedTeam[] = ['townsfolk', 'outsider', 'minion', 'demon'];

/** The base counts for 5 to 15 players. Above 15, extra players are Travellers, so 15 is used. */
export function baseCounts(playerCount: number): TeamCounts {
  const clamped = Math.min(15, Math.max(5, playerCount));
  return { ...(table[clamped] as TeamCounts) };
}
