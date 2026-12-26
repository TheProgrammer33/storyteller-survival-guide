// Jinx lookup between pairs of characters, in either order.
import jinxJson from '../content/official/jinxes.json';
import { jinxFileSchema } from './schemas';

export interface Jinx {
  firstId: string;
  secondId: string;
  reason: string;
}

const jinxes: Jinx[] = jinxFileSchema
  .parse(jinxJson)
  .flatMap((entry) => entry.jinx.map((pair) => ({ firstId: entry.id, secondId: pair.id, reason: pair.reason })));

/** Every official jinx pair (131 when checked). */
export function allJinxes(): readonly Jinx[] {
  return jinxes;
}

/** The jinx between two characters, if any. */
export function jinxBetween(characterA: string, characterB: string): Jinx | undefined {
  return jinxes.find(
    (jinx) =>
      (jinx.firstId === characterA && jinx.secondId === characterB) ||
      (jinx.firstId === characterB && jinx.secondId === characterA),
  );
}

/** All jinxes where both characters are in the given list. */
export function jinxesAmong(characterIds: readonly string[]): Jinx[] {
  const present = new Set(characterIds);
  return jinxes.filter((jinx) => present.has(jinx.firstId) && present.has(jinx.secondId));
}

/** All jinxes that involve one character. */
export function jinxesFor(characterId: string): Jinx[] {
  return jinxes.filter((jinx) => jinx.firstId === characterId || jinx.secondId === characterId);
}
