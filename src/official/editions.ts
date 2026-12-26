// Edition names and the character lists of the three base scripts.
import { allRoles } from './roles';

export const editionLabels: Record<string, string> = {
  tb: 'Trouble Brewing',
  bmr: 'Bad Moon Rising',
  snv: 'Sects & Violets',
  carousel: 'Experimental',
  fabled: 'Fabled',
  loric: 'Loric',
};

export const baseEditions = ['tb', 'bmr', 'snv'] as const;
export type BaseEdition = (typeof baseEditions)[number];

/** True for the three main scripts, which get full smart help (spec section 11). */
export function isBaseEdition(edition: string): edition is BaseEdition {
  return (baseEditions as readonly string[]).includes(edition);
}

/** Character ids of a base script, without its Travellers. */
export function baseScriptCharacters(edition: BaseEdition): string[] {
  return allRoles()
    .filter((role) => role.edition === edition && role.team !== 'traveller')
    .map((role) => role.id);
}

/** Traveller ids that belong to an edition. */
export function editionTravellers(edition: string): string[] {
  return allRoles()
    .filter((role) => role.edition === edition && role.team === 'traveller')
    .map((role) => role.id);
}
