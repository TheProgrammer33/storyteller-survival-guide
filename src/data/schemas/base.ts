// Fields every stored record shares, so sync can be added later without reshaping data (spec section 3).
import { z } from 'zod';

/** Current schema version of every record. Bump it and add a migration in data/migrations.ts when a shape changes. */
export const recordSchemaVersion = 1;

export const baseRecordShape = {
  id: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
  schemaVersion: z.number().int().default(recordSchemaVersion),
};

export const baseRecordSchema = z.object(baseRecordShape);
export type BaseRecord = z.infer<typeof baseRecordSchema>;

/** Optional marker for imported items that need a second look (spec section 15). */
export const needsReviewShape = {
  needsReview: z.array(z.string()).default([]),
  importKey: z.string().optional(),
};
