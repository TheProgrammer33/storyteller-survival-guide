// Wiki links for characters, with an override map for names that do not follow the usual pattern.
import { roleName } from './roles';

const wikiBase = 'https://wiki.bloodontheclocktower.com/';

/** Page titles that differ from the character name. Checked by scripts/check-wiki-links.ts. */
export const wikiTitleOverrides: Record<string, string> = {};

/** The wiki page title for a character. */
export function wikiTitle(characterId: string): string {
  return wikiTitleOverrides[characterId] ?? roleName(characterId);
}

/** The wiki URL: base plus the name with spaces as underscores and special characters encoded (spec section 5). */
export function wikiUrl(characterId: string): string {
  return wikiBase + encodeURIComponent(wikiTitle(characterId).replace(/ /g, '_')).replace(/%2F/g, '/');
}

/** A wiki URL for any page title (rules pages and so on). */
export function wikiPageUrl(pageTitle: string): string {
  return wikiBase + encodeURIComponent(pageTitle.replace(/ /g, '_'));
}
