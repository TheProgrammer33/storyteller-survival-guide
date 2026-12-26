// Fills blanks such as [dead], [alive], [dead list], [revived], [partner] and [winner] in read-aloud text (spec section 13).
// [Player] is a removed name from imported text and is left as it is.

export type BlankValues = Partial<Record<'dead' | 'alive' | 'dead list' | 'revived' | 'partner' | 'winner', string>>;

const blankPattern = /\[(dead list|dead|alive|revived|partner|winner)\]/gi;

/** Every distinct blank in the text, in order. */
export function blanksIn(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(blankPattern)) {
    const name = (match[1] ?? '').toLowerCase();
    if (!found.includes(name)) found.push(name);
  }
  return found;
}

/** Replaces the blanks we have values for and leaves the rest showing. */
export function fillBlanks(text: string, values: BlankValues): string {
  return text.replace(blankPattern, (whole, name: string) => values[name.toLowerCase() as keyof BlankValues] ?? whole);
}
