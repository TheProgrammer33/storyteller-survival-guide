// Read-only lookup of the bundled official characters.
import rolesJson from '../content/official/roles.json';
import { rolesFileSchema, type Role, type Team } from './schemas';

const roles: Role[] = rolesFileSchema.parse(rolesJson);
const rolesById = new Map(roles.map((role) => [role.id, role]));

/** Every official character, in file order (spec section 5). */
export function allRoles(): readonly Role[] {
  return roles;
}

/** One official character, or undefined for an unknown id. */
export function findRole(characterId: string): Role | undefined {
  return rolesById.get(characterId);
}

/** One official character; throws for an unknown id. Use only where the id came from the data itself. */
export function getRole(characterId: string): Role {
  const role = rolesById.get(characterId);
  if (!role) throw new Error(`Unknown character: ${characterId}`);
  return role;
}

/** The character's display name, falling back to the id. */
export function roleName(characterId: string): string {
  return rolesById.get(characterId)?.name ?? characterId;
}

/** Compares two names A to Z, ignoring case and accents (spec section 12). */
export function compareNames(firstName: string, secondName: string): number {
  return firstName.localeCompare(secondName, undefined, { sensitivity: 'base' });
}

/** Characters sorted A to Z by name (spec section 12). */
export function sortRolesByName(roles: readonly Role[]): Role[] {
  return [...roles].sort((first, second) => compareNames(first.name, second.name));
}

/** Character ids sorted A to Z by their display name (spec section 12). */
export function sortIdsByName(characterIds: readonly string[]): string[] {
  return [...characterIds].sort((first, second) => compareNames(roleName(first), roleName(second)));
}

export const characterTypes: readonly Team[] = ['townsfolk', 'outsider', 'minion', 'demon'];
export const allTeams: readonly Team[] = ['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric'];

export const teamLabels: Record<Team, string> = {
  townsfolk: 'Townsfolk',
  outsider: 'Outsiders',
  minion: 'Minions',
  demon: 'Demon',
  traveller: 'Travellers',
  fabled: 'Fabled',
  loric: 'Loric',
};

/** True for the teams that start good. */
export function isGoodTeam(team: Team): boolean {
  return team === 'townsfolk' || team === 'outsider';
}

/** True for the teams that start evil. */
export function isEvilTeam(team: Team): boolean {
  return team === 'minion' || team === 'demon';
}

/** True if the role carries the given special flag from roles.json. */
export function hasSpecial(characterId: string, specialName: string): boolean {
  return rolesById.get(characterId)?.special?.some((special) => special.name === specialName) ?? false;
}
