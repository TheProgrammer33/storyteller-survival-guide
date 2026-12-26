// Night order from nightsheet.json, including the special dusk, minion info, demon info and dawn entries.
import nightJson from '../content/official/nightsheet.json';
import { nightSheetSchema } from './schemas';

const nightSheet = nightSheetSchema.parse(nightJson);

export const specialNightEntries = ['dusk', 'minioninfo', 'demoninfo', 'dawn'] as const;
export type SpecialNightEntry = (typeof specialNightEntries)[number];

export function isSpecialNightEntry(entryId: string): entryId is SpecialNightEntry {
  return (specialNightEntries as readonly string[]).includes(entryId);
}

/** The full official order for the first night or other nights (spec section 5: never hard-coded). */
export function nightOrder(isFirstNight: boolean): readonly string[] {
  return isFirstNight ? nightSheet.firstNight : nightSheet.otherNight;
}

/** The position of an entry in the night order, or -1 if it does not act that night. */
export function nightPosition(entryId: string, isFirstNight: boolean): number {
  return nightOrder(isFirstNight).indexOf(entryId);
}

/** The given ids that act tonight, in official order. Special entries are included when present in the list. */
export function orderForNight(entryIds: readonly string[], isFirstNight: boolean): string[] {
  const wanted = new Set(entryIds);
  return nightOrder(isFirstNight).filter((entryId) => wanted.has(entryId));
}
