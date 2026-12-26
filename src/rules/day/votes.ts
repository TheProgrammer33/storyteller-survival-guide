// Vote counting: votes needed, who is about to die, and ghost votes (spec section 9).
import { isLiving, livingPlayers, nameAt } from '../status/players';
import { nominationsOn } from '../status/timeline';
import type { GameState, Nomination } from '../types';

/** Votes needed to execute: at least half the living players, rounded up. */
export function votesNeeded(state: GameState): number {
  return Math.ceil(livingPlayers(state).length / 2);
}

/** Votes needed to exile a Traveller: half of all players, rounded up. Dead players may vote freely. */
export function exileVotesNeeded(state: GameState): number {
  return Math.ceil(state.players.length / 2);
}

export interface OnTheBlock {
  seat: number | null;
  voteCount: number;
  tied: boolean;
  text: string;
}

/** Who is about to die from today's votes: the highest count that meets the threshold; a tie means nobody. */
export function aboutToDie(state: GameState, day: number): OnTheBlock {
  const needed = votesNeeded(state);
  const qualifying = nominationsOn(state, day).filter((nomination) => !nomination.isExile && nomination.voteCount >= needed);
  if (!qualifying.length) return { seat: null, voteCount: 0, tied: false, text: `Nobody yet. ${needed} votes needed.` };
  const top = Math.max(...qualifying.map((nomination) => nomination.voteCount));
  const leaders = qualifying.filter((nomination) => nomination.voteCount === top);
  if (leaders.length > 1) return { seat: null, voteCount: top, tied: true, text: `Tied at ${top}: nobody is about to die.` };
  const leader = leaders[0] as Nomination;
  return { seat: leader.nominee, voteCount: top, tied: false, text: `${nameAt(state, leader.nominee)} is about to die with ${top} votes.` };
}

/** Warnings for a nomination that is unusual but allowed (spec section 9: warnings never block). */
export function nominationWarnings(state: GameState, day: number, nominator: number | null, nominee: number): string[] {
  const warnings: string[] = [];
  const today = nominationsOn(state, day).filter((nomination) => !nomination.isExile);
  const nominatorPlayer = state.players.find((player) => player.seat === nominator);
  if (nominator !== null && today.some((nomination) => nomination.nominator === nominator)) warnings.push(`${nameAt(state, nominator)} has already nominated today.`);
  if (today.some((nomination) => nomination.nominee === nominee)) warnings.push(`${nameAt(state, nominee)} has already been nominated today.`);
  if (nominatorPlayer && !isLiving(nominatorPlayer)) warnings.push(`${nominatorPlayer.name} is dead and cannot nominate.`);
  return warnings;
}

/** Players whose vote would use up their ghost vote, or who have none left. */
export function ghostVoteState(state: GameState, seat: number): 'alive' | 'ghost-available' | 'ghost-used' {
  const player = state.players.find((candidate) => candidate.seat === seat);
  if (!player || isLiving(player)) return 'alive';
  return player.ghostVoteUsed ? 'ghost-used' : 'ghost-available';
}
