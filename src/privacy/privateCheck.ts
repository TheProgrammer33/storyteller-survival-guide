// Finds private content in files that would be committed or built (spec section 2, Privacy).
// The private folder holds the owner's starter data and sounds. None of it may appear in tracked files or in dist.
// Pure functions, so the unit test can run them on made-up data; scripts/check-private.ts runs them on the repo.

export interface FileText {
  path: string;
  text: string;
}

export interface Leak {
  path: string;
  reason: string;
}

/** How long a piece of private text must be before it counts. Shorter strings are too common to be telling. */
export const fingerprintLength = 48;

function normalise(text: string): string {
  return text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
}

function collectStrings(value: unknown, into: string[]): void {
  if (typeof value === 'string') into.push(value);
  else if (Array.isArray(value)) for (const item of value) collectStrings(item, into);
  else if (value && typeof value === 'object') for (const item of Object.values(value)) collectStrings(item, into);
}

/** Takes a slice from the middle of every long string in the starter file. Official ability text is left out. */
export function fingerprintsFrom(starter: unknown, ignore: ReadonlySet<string> = new Set()): string[] {
  const strings: string[] = [];
  collectStrings(starter, strings);
  const prints = new Set<string>();
  for (const raw of strings) {
    const text = normalise(raw);
    if (text.length < fingerprintLength || ignore.has(text)) continue;
    const start = Math.floor((text.length - fingerprintLength) / 2);
    prints.add(text.slice(start, start + fingerprintLength));
  }
  return [...prints];
}

/** Returns every file that is inside private/ or contains a fingerprint. */
export function findPrivateLeaks(files: readonly FileText[], fingerprints: readonly string[], privateFileNames: readonly string[] = []): Leak[] {
  const leaks: Leak[] = [];
  for (const file of files) {
    const path = file.path.replace(/\\/g, '/');
    if (path === 'private' || path.startsWith('private/')) {
      leaks.push({ path, reason: 'is inside the private folder' });
      continue;
    }
    const name = path.split('/').pop() ?? path;
    if (privateFileNames.includes(name)) leaks.push({ path, reason: 'has the same name as a private file' });
    const text = normalise(file.text);
    const hit = fingerprints.find((print) => text.includes(print));
    if (hit) leaks.push({ path, reason: `contains private text: "${hit}"` });
  }
  return leaks;
}
