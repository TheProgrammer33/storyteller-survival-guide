// Records for scripts, character sets, house characters, character notes, read-aloud texts and checklists.
import { z } from 'zod';
import { baseRecordShape, needsReviewShape } from './base';
import { setupCharacterSchema } from './game';

export const scriptSchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  name: z.string(),
  author: z.string().default(''),
  characterIds: z.array(z.string()),
  source: z.enum(['official', 'owner', 'import']).default('owner'),
  basedOn: z.string().nullable().default(null),
  /** The original script tool JSON: `_meta` and custom characters, kept for a faithful export. */
  meta: z.record(z.string(), z.unknown()).nullable().default(null),
  customCharacters: z.array(z.record(z.string(), z.unknown())).default([]),
  houseRuleIds: z.array(z.string()).default([]),
});
export type Script = z.infer<typeof scriptSchema>;

export const characterSetSchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  title: z.string(),
  scriptId: z.string(),
  playerCount: z.number().int().nullable(),
  characters: z.array(setupCharacterSchema),
  demonBluffs: z.array(z.string()).default([]),
  fabled: z.array(z.string()).default([]),
  /** Numbers some characters need at setup, such as extra Village Idiots or the Xaan's X (spec section 7). */
  setupNumbers: z.record(z.string(), z.number()).default({}),
  notes: z.string().default(''),
  playedCount: z.number().int().default(0),
  isIdea: z.boolean().default(false),
});
export type CharacterSet = z.infer<typeof characterSetSchema>;

export const houseCharacterSchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  baseId: z.string(),
  name: z.string(),
  title: z.string(),
  ability: z.string(),
});
export type HouseCharacter = z.infer<typeof houseCharacterSchema>;

export const characterNoteSchema = z.object({
  ...baseRecordShape,
  characterId: z.string(),
  text: z.string().default(''),
  wantToTry: z.boolean().default(false),
  owned: z.boolean().default(true),
  standingReminders: z.array(z.string()).default([]),
});
export type CharacterNote = z.infer<typeof characterNoteSchema>;

export const readAloudSchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  category: z.string(),
  title: z.string(),
  text: z.string(),
  source: z.enum(['bundled', 'owner', 'import']).default('owner'),
  hidden: z.boolean().default(false),
  favorite: z.boolean().default(false),
  lastUsedAt: z.string().nullable().default(null),
  queuedFor: z.string().nullable().default(null),
});
export type ReadAloudText = z.infer<typeof readAloudSchema>;

export const deathStoryKinds = ['none', 'one', 'many', 'revived'] as const;
export const deathStorySchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  when: z.enum(deathStoryKinds),
  text: z.string(),
  source: z.enum(['bundled', 'owner', 'import']).default('owner'),
  hidden: z.boolean().default(false),
  favorite: z.boolean().default(false),
  lastUsedAt: z.string().nullable().default(null),
});
export type DeathStory = z.infer<typeof deathStorySchema>;

export const checklistPhases = ['before-people-arrive', 'start-of-game', 'night', 'day'] as const;
export const checklistSchema = z.object({
  ...baseRecordShape,
  phase: z.enum(checklistPhases),
  items: z.array(z.string()),
});
export type Checklist = z.infer<typeof checklistSchema>;
