// The official script tool's JSON: an array whose first item may be `_meta`, then character ids as strings or
// `{ id }` objects, plus full custom character objects (spec section 12). Import then export keeps the meaning.
import { findRole } from '../official/roles';

export interface ParsedScript {
  name: string;
  author: string;
  characterIds: string[];
  meta: Record<string, unknown> | null;
  customCharacters: Record<string, unknown>[];
  /** Ids that are neither official characters nor full custom characters. */
  unknownIds: string[];
}

/** Script tool ids have used several spellings ("fortune_teller", "Fortune Teller"); ours are lowercase letters and digits. */
export function normaliseCharacterId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Parses script tool JSON. Throws a readable error if it is not a script. */
export function parseScriptJson(text: string): ParsedScript {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!Array.isArray(json)) throw new Error('A script file is a list of characters. This file is not a list.');
  let meta: Record<string, unknown> | null = null;
  const characterIds: string[] = [];
  const customCharacters: Record<string, unknown>[] = [];
  const unknownIds: string[] = [];
  for (const item of json) {
    const rawId = typeof item === 'string' ? item : isRecord(item) && typeof item.id === 'string' ? item.id : null;
    if (rawId === null) continue;
    if (rawId === '_meta' && isRecord(item)) {
      meta = { ...item };
      continue;
    }
    const id = normaliseCharacterId(rawId);
    if (findRole(id)) {
      if (!characterIds.includes(id)) characterIds.push(id);
    } else if (isRecord(item) && typeof item.ability === 'string' && typeof item.team === 'string') {
      customCharacters.push({ ...item });
      characterIds.push(rawId);
    } else {
      unknownIds.push(rawId);
    }
  }
  const name = typeof meta?.name === 'string' && meta.name.trim() ? meta.name : 'Imported script';
  const author = typeof meta?.author === 'string' ? meta.author : '';
  return { name, author, characterIds, meta, customCharacters, unknownIds };
}

/** Builds script tool JSON from a stored script. Official characters are written as plain ids. */
export function scriptToJson(script: { name: string; author: string; characterIds: readonly string[]; meta: Record<string, unknown> | null; customCharacters: readonly Record<string, unknown>[] }): unknown[] {
  const meta: Record<string, unknown> = { ...(script.meta ?? {}), id: '_meta', name: script.name };
  if (script.author) meta.author = script.author;
  else delete meta.author;
  const items: unknown[] = [meta];
  for (const id of script.characterIds) {
    const custom = script.customCharacters.find((character) => character.id === id);
    items.push(custom ?? id);
  }
  return items;
}
