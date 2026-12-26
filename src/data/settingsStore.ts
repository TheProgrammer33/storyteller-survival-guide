// Typed app settings with defaults, stored as key-value records.
import { z } from 'zod';
import { repositories } from './repositories';
import { useLive } from './useLive';
import { tuning } from '../config/tuning';
import { stableId } from '../utils/ids';

export const settingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'follow-game']).default('light'),
  dayTimerSeconds: z.number().int().positive().default(tuning.dayTimerSeconds),
  talkTimerSeconds: z.number().int().positive().default(tuning.talkTimerSeconds),
  nightView: z.enum(['list', 'single']).default('list'),
  dayVolume: z.number().min(0).max(1).default(0.6),
  nightVolume: z.number().min(0).max(1).default(0.6),
  bellVolume: z.number().min(0).max(1).default(0.8),
  lastBackupAt: z.string().nullable().default(null),
  lastDataChangeAt: z.string().nullable().default(null),
  lastAutoBackupDate: z.string().nullable().default(null),
  persistRequested: z.boolean().default(false),
  checklistTemplate: z.array(z.string()).default([]),
  currentGameId: z.string().nullable().default(null),
  currentNightId: z.string().nullable().default(null),
  quizScope: z.string().default('next'),
});
export type Settings = z.infer<typeof settingsSchema>;
export type SettingKey = keyof Settings;

const defaults: Settings = settingsSchema.parse({});

function settingId(key: string): string {
  return stableId(`setting:${key}`);
}

/** Reads one setting, or its default. */
export async function readSetting<Key extends SettingKey>(key: Key): Promise<Settings[Key]> {
  const record = await repositories.settings.get(settingId(key));
  if (!record || record.deletedAt) return defaults[key];
  const parsed = settingsSchema.shape[key].safeParse(record.value);
  return (parsed.success ? parsed.data : defaults[key]) as Settings[Key];
}

/** Writes one setting. */
export async function writeSetting<Key extends SettingKey>(key: Key, value: Settings[Key]): Promise<void> {
  const id = settingId(key);
  const existing = await repositories.settings.get(id);
  if (existing) await repositories.settings.put({ ...existing, value, deletedAt: null });
  else await repositories.settings.create({ id, key, value });
}

/** Reads every setting at once. */
export async function readAllSettings(): Promise<Settings> {
  const records = await repositories.settings.list();
  const raw: Record<string, unknown> = {};
  for (const record of records) raw[record.key] = record.value;
  const parsed = settingsSchema.safeParse(raw);
  return parsed.success ? parsed.data : defaults;
}

/** All settings, live. Returns defaults until loaded. */
export function useSettings(): Settings {
  return useLive(readAllSettings, []) ?? defaults;
}

/** Arbitrary named lists imported from the starter data (penalties, Zenomancer goals, standing reminders). */
export async function readNamedList<T>(name: string): Promise<T[]> {
  const record = await repositories.settings.get(settingId(`list:${name}`));
  return record && !record.deletedAt && Array.isArray(record.value) ? (record.value as T[]) : [];
}

export async function writeNamedList<T>(name: string, items: T[]): Promise<void> {
  const id = settingId(`list:${name}`);
  const existing = await repositories.settings.get(id);
  if (existing) await repositories.settings.put({ ...existing, value: items, deletedAt: null });
  else await repositories.settings.create({ id, key: `list:${name}`, value: items });
}

export function useNamedList<T>(name: string): T[] {
  return useLive(() => readNamedList<T>(name), [name]) ?? [];
}
