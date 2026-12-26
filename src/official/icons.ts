// Character icon paths, choosing the good or evil version where one exists.
import iconJson from '../content/official/icons.json';
import { findRole, isEvilTeam } from './roles';

type IconSet = { plain?: string; good?: string; evil?: string };
const icons = iconJson as Record<string, IconSet>;

/** The served path of a character's icon, in its natural alignment unless one is given. */
export function iconPath(characterId: string, alignment?: 'good' | 'evil'): string | undefined {
  const set = icons[characterId];
  if (!set) return undefined;
  const role = findRole(characterId);
  const natural = role && isEvilTeam(role.team) ? 'evil' : 'good';
  const wanted = alignment ?? natural;
  return (wanted === 'evil' ? set.evil : set.good) ?? set.plain ?? set.good ?? set.evil;
}
