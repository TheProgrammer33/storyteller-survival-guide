// Statistics for the Past games tab (spec section 14). Pure functions over finished games, so they can be tested.
// History starts with the first game recorded in the site; past games are not imported.
import { findRole } from '../official/roles';
import type { Alignment, GameState } from './types';

export interface GameEntry {
  gameId: string;
  scriptId: string;
  scriptName: string;
  /** When the game ended, or was last changed. */
  when: string;
  winner: Alignment | null;
  final: GameState;
  /** Player names by seat number, used as the player key. */
  names: Record<number, string>;
}

/** Fewer games than this and no win rate is shown. */
export const minimumGamesForRate = 3;

export interface PlayerStats {
  name: string;
  games: number;
  good: number;
  evil: number;
  wins: number;
  goodWins: number;
  evilWins: number;
  survived: number;
  nominations: number;
  characters: Record<string, number>;
}

export interface CharacterStats {
  characterId: string;
  used: number;
  lastUsed: string;
  wins: number;
  decided: number;
}

export interface ScriptStats {
  scriptId: string;
  scriptName: string;
  games: number;
  goodWins: number;
  evilWins: number;
  averageDays: number;
}

/** A rate as text, or null when there are too few games to say. */
export function rate(part: number, whole: number): string | null {
  if (whole < minimumGamesForRate) return null;
  return `${Math.round((part / whole) * 100)}% of ${whole}`;
}

export function playerStats(entries: readonly GameEntry[]): PlayerStats[] {
  const byName = new Map<string, PlayerStats>();
  for (const entry of entries) {
    for (const player of entry.final.players) {
      const name = entry.names[player.seat]?.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const stats = byName.get(key) ?? { name, games: 0, good: 0, evil: 0, wins: 0, goodWins: 0, evilWins: 0, survived: 0, nominations: 0, characters: {} };
      stats.games += 1;
      if (player.alignment === 'good') stats.good += 1;
      else stats.evil += 1;
      if (entry.winner && entry.winner === player.alignment) {
        stats.wins += 1;
        if (player.alignment === 'good') stats.goodWins += 1;
        else stats.evilWins += 1;
      }
      if (player.alive) stats.survived += 1;
      stats.nominations += Object.values(entry.final.nominations).flat().filter((nomination) => nomination.nominator === player.seat).length;
      if (player.characterId) stats.characters[player.characterId] = (stats.characters[player.characterId] ?? 0) + 1;
      byName.set(key, stats);
    }
  }
  return [...byName.values()].sort((first, second) => second.games - first.games || first.name.localeCompare(second.name));
}

export function characterStats(entries: readonly GameEntry[]): CharacterStats[] {
  const byId = new Map<string, CharacterStats>();
  for (const entry of entries) {
    const seen = new Set<string>();
    for (const player of entry.final.players) {
      const id = player.characterId;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const stats = byId.get(id) ?? { characterId: id, used: 0, lastUsed: '', wins: 0, decided: 0 };
      stats.used += 1;
      if (entry.when > stats.lastUsed) stats.lastUsed = entry.when;
      if (entry.winner) {
        stats.decided += 1;
        if (entry.winner === player.alignment) stats.wins += 1;
      }
      byId.set(id, stats);
    }
  }
  return [...byId.values()].sort((first, second) => second.used - first.used);
}

/** Characters used in 3 or more of the last 6 games. */
export function overusedCharacters(entries: readonly GameEntry[], lastGames = 6, threshold = 3): { characterId: string; count: number }[] {
  const recent = [...entries].sort((first, second) => second.when.localeCompare(first.when)).slice(0, lastGames);
  const counts = new Map<string, number>();
  for (const entry of recent) {
    for (const id of new Set(entry.final.players.map((player) => player.characterId).filter((value): value is string => Boolean(value)))) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return [...counts.entries()].filter(([, count]) => count >= threshold).map(([characterId, count]) => ({ characterId, count })).sort((first, second) => second.count - first.count);
}

/** Characters on a script never used in a recorded game. */
export function neverUsed(scriptCharacterIds: readonly string[], entries: readonly GameEntry[]): string[] {
  const used = new Set(entries.flatMap((entry) => entry.final.players.map((player) => player.characterId)));
  return scriptCharacterIds.filter((id) => findRole(id) && !used.has(id));
}

export function scriptStats(entries: readonly GameEntry[]): ScriptStats[] {
  const byScript = new Map<string, ScriptStats & { totalDays: number }>();
  for (const entry of entries) {
    const stats = byScript.get(entry.scriptId) ?? { scriptId: entry.scriptId, scriptName: entry.scriptName, games: 0, goodWins: 0, evilWins: 0, averageDays: 0, totalDays: 0 };
    stats.games += 1;
    if (entry.winner === 'good') stats.goodWins += 1;
    if (entry.winner === 'evil') stats.evilWins += 1;
    stats.totalDays += entry.final.phase.kind === 'day' ? entry.final.phase.number : Math.max(0, entry.final.phase.number - 1);
    byScript.set(entry.scriptId, stats);
  }
  return [...byScript.values()].map(({ totalDays, ...stats }) => ({ ...stats, averageDays: stats.games ? Math.round((totalDays / stats.games) * 10) / 10 : 0 }));
}
