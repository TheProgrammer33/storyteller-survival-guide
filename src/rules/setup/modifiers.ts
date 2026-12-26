// Characters whose ability has square brackets: allowed changes to the counts, added together (spec section 7).
import type { CountedTeam, TeamCounts } from './counts';

export interface SetupModifier {
  /** Allowed changes per team; the final count may be any sum of one choice from each modifier. */
  deltas: Partial<Record<CountedTeam, number[]>>;
  /** True if any number of Outsiders is allowed (Kazali, Lord of Typhon). */
  anyOutsiders?: boolean;
  note: string;
}

export const setupModifiers: Record<string, SetupModifier> = {
  baron: { deltas: { outsider: [2] }, note: '+2 Outsiders' },
  godfather: { deltas: { outsider: [-1, 1] }, note: '-1 or +1 Outsider' },
  fanggu: { deltas: { outsider: [1] }, note: '+1 Outsider' },
  vigormortis: { deltas: { outsider: [-1] }, note: '-1 Outsider' },
  balloonist: { deltas: { outsider: [0, 1] }, note: '+0 or +1 Outsider' },
  hermit: { deltas: { outsider: [0, -1] }, note: '-0 or -1 Outsider' },
  xaan: { deltas: {}, note: 'X Outsiders, where X is the night all Townsfolk are poisoned' },
  kazali: { deltas: {}, anyOutsiders: true, note: 'Any number of Outsiders; the Demon chooses which players are which Minions' },
  lordoftyphon: { deltas: { minion: [1] }, anyOutsiders: true, note: '+1 Minion; evil sit in a line with the Demon in the middle; any number of Outsiders' },
  lilmonsta: { deltas: { minion: [1] }, note: "+1 Minion; Lil' Monsta is not in the holders" },
  villageidiot: { deltas: {}, note: '+0 to +2 extra Village Idiots; one extra is drunk' },
  huntsman: { deltas: {}, note: 'Adds the Damsel' },
  choirboy: { deltas: {}, note: 'Adds the King' },
  bountyhunter: { deltas: {}, note: '1 Townsfolk is evil' },
  marionette: { deltas: {}, note: 'Must sit next to the Demon' },
  summoner: { deltas: { demon: [-1] }, note: 'No Demon at the start' },
  atheist: { deltas: {}, note: 'No evil characters' },
  legion: { deltas: {}, note: 'Most players are Legion' },
  sentinel: { deltas: { outsider: [-1, 0, 1] }, note: 'There might be 1 extra or 1 fewer Outsider' },
};

/** All sums from picking one delta from each list. */
function combineDeltas(lists: number[][]): number[] {
  return [...lists.reduce((sums, list) => new Set([...sums].flatMap((sum) => list.map((delta) => sum + delta))), new Set([0]))].sort((first, second) => first - second);
}

export interface CountTargets {
  allowed: Record<CountedTeam, number[]>;
  anyOutsiders: boolean;
  notes: string[];
  skipCounts: boolean;
}

/**
 * The allowed counts for the chosen characters. Townsfolk make up the difference.
 * `numbers` holds owner answers such as the Xaan's X and the number of extra Village Idiots.
 */
export function countTargets(base: TeamCounts, playerCount: number, characterIds: readonly string[], numbers: Record<string, number> = {}): CountTargets {
  const active = characterIds.filter((id) => setupModifiers[id]);
  const notes = active.map((id) => setupModifiers[id]?.note ?? '');
  const deltaLists = (team: CountedTeam) => active.map((id) => setupModifiers[id]?.deltas[team] ?? [0]);
  let outsiders = combineDeltas(deltaLists('outsider')).map((delta) => base.outsider + delta);
  const minions = combineDeltas(deltaLists('minion')).map((delta) => base.minion + delta);
  let demons = combineDeltas(deltaLists('demon')).map((delta) => base.demon + delta);
  const anyOutsiders = active.some((id) => setupModifiers[id]?.anyOutsiders);
  if (characterIds.includes('xaan') && numbers.xaan !== undefined) outsiders = [numbers.xaan];
  if (anyOutsiders) outsiders = Array.from({ length: playerCount - minions[0]! - demons[0]! + 1 }, (_, index) => index);
  if (characterIds.includes('atheist')) demons = [0];
  outsiders = [...new Set(outsiders.map((count) => Math.max(0, count)))];
  const atheist = characterIds.includes('atheist');
  const minionCounts = atheist ? [0] : minions;
  const townsfolk = [...new Set(outsiders.flatMap((outsiderCount) => minionCounts.flatMap((minionCount) => demons.map((demonCount) => playerCount - outsiderCount - minionCount - demonCount))))].sort((first, second) => first - second);
  return {
    allowed: { townsfolk, outsider: outsiders.sort((first, second) => first - second), minion: minionCounts, demon: demons },
    anyOutsiders,
    notes,
    skipCounts: characterIds.includes('legion'),
  };
}

/** "4", "4 or 6", or "any". */
export function describeAllowed(values: readonly number[], any = false): string {
  if (any) return 'any';
  if (values.length <= 1) return String(values[0] ?? 0);
  if (values.length === 2) return `${values[0]} or ${values[1]}`;
  return `${values.slice(0, -1).join(', ')} or ${values[values.length - 1]}`;
}
