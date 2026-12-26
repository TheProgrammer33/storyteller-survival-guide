// Zod schemas for the official botc-release data files (roles, jinxes, night sheet).
import { z } from 'zod';

export const teamSchema = z.enum(['townsfolk', 'outsider', 'minion', 'demon', 'traveller', 'fabled', 'loric']);
export type Team = z.infer<typeof teamSchema>;

export const specialSchema = z.object({
  type: z.string(),
  name: z.string(),
  value: z.union([z.string(), z.number()]).optional(),
  time: z.string().optional(),
  global: z.string().optional(),
});

/** One official character (spec section 5). */
export const roleSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+$/),
  name: z.string().min(1),
  team: teamSchema,
  edition: z.string(),
  ability: z.string(),
  flavor: z.string().optional(),
  firstNightReminder: z.string().optional(),
  otherNightReminder: z.string().optional(),
  reminders: z.array(z.string()).default([]),
  remindersGlobal: z.array(z.string()).optional(),
  setup: z.boolean().default(false),
  special: z.array(specialSchema).optional(),
});
export type Role = z.infer<typeof roleSchema>;

export const rolesFileSchema = z.array(roleSchema).min(1);

export const jinxFileSchema = z.array(
  z.object({
    id: z.string(),
    jinx: z.array(z.object({ id: z.string(), reason: z.string() })),
  }),
);
export type JinxFile = z.infer<typeof jinxFileSchema>;

export const nightSheetSchema = z.object({
  firstNight: z.array(z.string()).min(1),
  otherNight: z.array(z.string()).min(1),
});
export type NightSheet = z.infer<typeof nightSheetSchema>;

export const sourceInfoSchema = z.object({
  repository: z.string(),
  commit: z.string(),
  fetchedAt: z.string(),
  counts: z.object({ roles: z.number(), jinxPairs: z.number(), icons: z.number() }),
});
