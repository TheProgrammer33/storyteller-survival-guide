// Record migrations, keyed by the version they upgrade from (spec section 15: migrations from the start).
import { recordSchemaVersion } from './schemas/base';
import type { TableName } from './database';

type RawRecord = Record<string, unknown>;
type Migration = (record: RawRecord, table: TableName) => RawRecord;

/**
 * migrations[n] turns a version-n record into a version-(n+1) record. There are none yet: version 1 is the first.
 * When a shape changes, bump recordSchemaVersion and add the step here, with a test in tests/unit/data.
 */
export const migrations: Record<number, Migration> = {};

/** Brings one stored or imported record up to the current schema version. */
export function migrateRecord(record: RawRecord, table: TableName): RawRecord {
  let current = { ...record };
  let version = typeof current.schemaVersion === 'number' ? current.schemaVersion : 1;
  while (version < recordSchemaVersion) {
    const step = migrations[version];
    if (!step) throw new Error(`No migration from version ${version} for ${table}.`);
    current = { ...step(current, table), schemaVersion: version + 1 };
    version += 1;
  }
  if (version > recordSchemaVersion) throw new Error(`This ${table} record is from a newer version of the site (${version}). Update the site first.`);
  return current;
}
