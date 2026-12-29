// A short description of a character set for lists: player count, plays and flags (spec section 7).
import type { CharacterSet } from '../../data/schemas/content';

/** "8 players, played twice", for a list entry. */
export function setFacts(set: CharacterSet): string {
  const players = set.playerCount ? `${set.playerCount} players` : 'any player count';
  const played = set.playedCount === 0 ? 'never played' : set.playedCount === 1 ? 'played once' : `played ${set.playedCount} times`;
  return [players, played, set.isIdea ? 'idea' : '', set.needsReview.length ? 'check this' : ''].filter(Boolean).join(', ');
}
