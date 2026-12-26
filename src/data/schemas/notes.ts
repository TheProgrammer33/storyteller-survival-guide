// Records for notes and reminders taken during play (spec section 10).
import { z } from 'zod';
import { baseRecordShape } from './base';

export const noteTypes = ['moment', 'claim', 'gossip', 'ruling', 'reminder', 'other'] as const;
export const noteTypeSchema = z.enum(noteTypes);
export type NoteType = z.infer<typeof noteTypeSchema>;

export const reminderTriggers = ['tonight', 'next-dawn', 'next-nominations', 'player-dies'] as const;

export const noteSchema = z.object({
  ...baseRecordShape,
  gameId: z.string().nullable(),
  nightId: z.string().nullable(),
  phaseLabel: z.string().default(''),
  text: z.string(),
  type: noteTypeSchema.default('moment'),
  playerSeats: z.array(z.number()).default([]),
  playerNames: z.array(z.string()).default([]),
  reminderTrigger: z.enum(reminderTriggers).nullable().default(null),
  reminderDone: z.boolean().default(false),
  gossipDay: z.number().nullable().default(null),
  gossipTruth: z.enum(['true', 'false', 'unknown']).nullable().default(null),
  favorite: z.boolean().default(false),
  imported: z.boolean().default(false),
  importKey: z.string().optional(),
});
export type Note = z.infer<typeof noteSchema>;
