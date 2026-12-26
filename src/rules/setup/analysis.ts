// Live counts and warnings for the character picker (spec section 7: warnings never block).
import { findRole, roleName, teamLabels } from '../../official/roles';
import { jinxesAmong } from '../../official/jinxes';
import { baseCounts, countedTeams, type CountedTeam } from './counts';
import { countTargets, describeAllowed, type CountTargets } from './modifiers';

export interface TeamTally {
  team: CountedTeam;
  picked: number;
  target: string;
  ok: boolean;
}

export interface SetupWarning {
  kind: 'count' | 'jinx' | 'partner' | 'recent' | 'demon' | 'note';
  text: string;
}

export interface SetupAnalysis {
  tallies: TeamTally[];
  targets: CountTargets;
  warnings: SetupWarning[];
}

const requiredPartners: Record<string, string> = { huntsman: 'damsel', choirboy: 'king' };

/** Counts picks by team. Extra Village Idiots count as Townsfolk. */
export function tallyPicks(characterIds: readonly string[], numbers: Record<string, number> = {}): Record<CountedTeam, number> {
  const tally: Record<CountedTeam, number> = { townsfolk: 0, outsider: 0, minion: 0, demon: 0 };
  for (const id of characterIds) {
    const team = findRole(id)?.team;
    if (team && team in tally) tally[team as CountedTeam] += 1;
  }
  if (characterIds.includes('villageidiot')) tally.townsfolk += numbers.villageidiot ?? 0;
  return tally;
}

/** Analyses the chosen characters against the player count. */
export function analyseSetup(
  characterIds: readonly string[],
  playerCount: number,
  options: { numbers?: Record<string, number>; recentlyUsed?: Record<string, number>; fabled?: readonly string[] } = {},
): SetupAnalysis {
  const numbers = options.numbers ?? {};
  const targets = countTargets(baseCounts(playerCount), playerCount, characterIds, numbers);
  const tally = tallyPicks(characterIds, numbers);
  const tallies = countedTeams.map((team) => {
    const allowed = targets.allowed[team];
    const any = team === 'outsider' && targets.anyOutsiders;
    return { team, picked: tally[team], target: describeAllowed(allowed, any), ok: targets.skipCounts || any || allowed.includes(tally[team]) };
  });
  const warnings: SetupWarning[] = [];
  for (const entry of tallies) {
    if (!entry.ok) warnings.push({ kind: 'count', text: `${teamLabels[entry.team]}: ${entry.picked} chosen, ${entry.target} expected.` });
  }
  if (playerCount > 15) warnings.push({ kind: 'note', text: 'More than 15 players: the extra players should be Travellers.' });
  for (const jinx of jinxesAmong([...characterIds, ...(options.fabled ?? [])])) {
    warnings.push({ kind: 'jinx', text: `Jinx, ${roleName(jinx.firstId)} and ${roleName(jinx.secondId)}: ${jinx.reason}` });
  }
  for (const [character, partner] of Object.entries(requiredPartners)) {
    if (characterIds.includes(character) && !characterIds.includes(partner)) {
      warnings.push({ kind: 'partner', text: `The ${roleName(character)} needs the ${roleName(partner)} in play.` });
    }
  }
  if (!characterIds.some((id) => findRole(id)?.team === 'demon') && !characterIds.includes('summoner') && !characterIds.includes('atheist')) {
    warnings.push({ kind: 'demon', text: 'No Demon chosen.' });
  }
  for (const [id, gamesAgo] of Object.entries(options.recentlyUsed ?? {})) {
    if (characterIds.includes(id)) warnings.push({ kind: 'recent', text: `${roleName(id)} was used ${gamesAgo === 1 ? 'last game' : `${gamesAgo} games ago`}.` });
  }
  for (const note of targets.notes) warnings.push({ kind: 'note', text: note });
  return { tallies, targets, warnings };
}
