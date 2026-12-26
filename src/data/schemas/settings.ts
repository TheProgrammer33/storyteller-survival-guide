// Records for sound files and key-value settings.
import { z } from 'zod';
import { baseRecordShape } from './base';

export const audioSlots = ['day', 'night', 'bell'] as const;
export type AudioSlot = (typeof audioSlots)[number];

export const audioTrackSchema = z.object({
  ...baseRecordShape,
  slot: z.enum(audioSlots),
  fileName: z.string(),
  mimeType: z.string(),
  bytes: z.instanceof(Blob),
});
export type AudioTrack = z.infer<typeof audioTrackSchema>;

export const settingSchema = z.object({
  ...baseRecordShape,
  key: z.string(),
  value: z.unknown(),
});
export type Setting = z.infer<typeof settingSchema>;
