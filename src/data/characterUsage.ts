// How often each character has been used in recorded games, and when last (spec section 12).
import { repositories } from './repositories';

export interface CharacterUsage {
  count: number;
  lastUsed: string | null;
}

export async function characterUsage(): Promise<Record<string, CharacterUsage>> {
  const games = await repositories.games.list();
  const usage: Record<string, CharacterUsage> = {};
  for (const game of games) {
    const when = game.endedAt ?? game.startedAt ?? game.createdAt;
    for (const id of new Set(game.characters.map((character) => character.characterId))) {
      const entry = (usage[id] ??= { count: 0, lastUsed: null });
      entry.count += 1;
      if (!entry.lastUsed || when > entry.lastUsed) entry.lastUsed = when;
    }
  }
  return usage;
}

/** The note record for a character, created on first edit. Ids are stable so starter imports merge. */
export function characterNoteId(characterId: string): string {
  return `characterNote:${characterId}`;
}

export async function saveCharacterNote(characterId: string, changes: { text?: string; wantToTry?: boolean; owned?: boolean; standingReminders?: string[] }): Promise<void> {
  const id = characterNoteId(characterId);
  const existing = await repositories.characterNotes.get(id);
  if (existing) await repositories.characterNotes.update(id, changes);
  else await repositories.characterNotes.create({ id, characterId, text: '', wantToTry: false, owned: true, standingReminders: [], ...changes });
}
