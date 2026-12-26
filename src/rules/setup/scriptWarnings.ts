// Script builder checks: counts by type against the usual shape, and warnings that never block (spec section 12).
import { jinxesAmong } from '../../official/jinxes';
import { findRole, roleName } from '../../official/roles';
import type { Team } from '../../official/schemas';
import { baseCounts } from './counts';

export const standardShape: Record<'townsfolk' | 'outsider' | 'minion' | 'demon', number> = { townsfolk: 13, outsider: 4, minion: 4, demon: 4 };

export interface ScriptCheck {
  counts: Record<Team, number>;
  warnings: string[];
}

const partners: [string, string][] = [['huntsman', 'damsel'], ['choirboy', 'king']];

/** Text clues used to spot characters that make information false. A heuristic, recorded in DECISIONS.md. */
const falseInfoPattern = /drunk|poison|false|register|mad\b|misregister|wrong/i;
const infoPattern = /\blearn|you start knowing|you know/i;

export function checkScript(characterIds: readonly string[], playerRange: [number, number] = [5, 15]): ScriptCheck {
  const counts: Record<Team, number> = { townsfolk: 0, outsider: 0, minion: 0, demon: 0, traveller: 0, fabled: 0, loric: 0 };
  const roles = characterIds.map((id) => findRole(id)).filter((role) => role !== undefined);
  for (const role of roles) counts[role.team] += 1;
  const warnings: string[] = [];
  if (!counts.demon) warnings.push('No Demon on the script.');
  const largest = baseCounts(Math.min(15, playerRange[1]));
  if (counts.townsfolk < largest.townsfolk + 3) warnings.push(`Only ${counts.townsfolk} Townsfolk: ${largest.townsfolk} are in play at ${playerRange[1]} players, plus 3 bluffs.`);
  if (counts.outsider < largest.outsider + 2) warnings.push(`Only ${counts.outsider} Outsiders: a Baron-style +2 at ${playerRange[1]} players would need ${largest.outsider + 2}.`);
  if (counts.minion < largest.minion) warnings.push(`Only ${counts.minion} Minions: ${largest.minion} are in play at ${playerRange[1]} players.`);
  for (const [first, second] of partners) {
    if (characterIds.includes(first) && !characterIds.includes(second)) warnings.push(`The ${roleName(first)} needs the ${roleName(second)} on the script.`);
  }
  const ids = new Set(characterIds);
  if (!roles.some((role) => role.team !== 'townsfolk' && falseInfoPattern.test(role.ability))) warnings.push('No source of false information, such as a Poisoner or Drunk.');
  if (!roles.some((role) => role.team === 'townsfolk' && infoPattern.test(role.ability))) warnings.push('No information characters.');
  for (const jinx of jinxesAmong([...ids])) warnings.push(`Jinx: ${roleName(jinx.firstId)} and ${roleName(jinx.secondId)}. ${jinx.reason}`);
  return { counts, warnings };
}
