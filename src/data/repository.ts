// A generic repository over one table: the only way the app reads and writes records (spec section 3).
import type { Table } from 'dexie';
import type { ZodType } from 'zod';
import { getDatabase, type StorytellerDatabase, type TableName } from './database';
import { recordSchemaVersion, type BaseRecord } from './schemas/base';
import { newId, stableId } from '../utils/ids';
import { nowIso } from '../utils/time';

export type NewRecord<T extends BaseRecord> = Omit<T, keyof BaseRecord> & Partial<Pick<T, 'id'>>;

export interface Repository<T extends BaseRecord> {
  get(id: string): Promise<T | undefined>;
  list(): Promise<T[]>;
  listIncludingDeleted(): Promise<T[]>;
  where(indexName: string, value: string | number): Promise<T[]>;
  create(fields: NewRecord<T>): Promise<T>;
  put(record: T): Promise<T>;
  bulkPut(records: T[]): Promise<void>;
  update(id: string, changes: Partial<T>): Promise<T | undefined>;
  remove(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  purge(id: string): Promise<void>;
}

let lastMarked = 0;

/** Records that data changed, for the 30-day backup reminder. Written at most once a minute. */
async function markDataChanged(): Promise<void> {
  const now = Date.now();
  if (now - lastMarked < 60_000) return;
  lastMarked = now;
  const timestamp = nowIso();
  const id = stableId('setting:lastDataChangeAt');
  const existing = await getDatabase().settings.get(id);
  await getDatabase().settings.put({
    id, key: 'lastDataChangeAt', value: timestamp, createdAt: existing?.createdAt ?? timestamp, updatedAt: timestamp,
    deletedAt: null, schemaVersion: recordSchemaVersion,
  });
}

/** Builds a repository for a table, validating every write with the record's Zod schema. */
export function createRepository<T extends BaseRecord>(tableName: TableName, schema: ZodType<T>): Repository<T> {
  const table = (): Table<T, string> => (getDatabase() as StorytellerDatabase)[tableName] as unknown as Table<T, string>;
  const notDeleted = (record: T) => record.deletedAt === null;

  async function put(record: T): Promise<T> {
    const validated = schema.parse({ ...record, updatedAt: nowIso() });
    await table().put(validated);
    if (tableName !== 'settings') await markDataChanged();
    return validated;
  }

  return {
    async get(id) {
      return table().get(id);
    },
    async list() {
      return (await table().toArray()).filter(notDeleted);
    },
    async listIncludingDeleted() {
      return table().toArray();
    },
    async where(indexName, value) {
      return (await table().where(indexName).equals(value).toArray()).filter(notDeleted);
    },
    async create(fields) {
      const timestamp = nowIso();
      const record = {
        id: newId(),
        ...fields,
        createdAt: timestamp,
        updatedAt: timestamp,
        deletedAt: null,
        schemaVersion: recordSchemaVersion,
      } as unknown as T;
      return put(record);
    },
    put,
    async bulkPut(records) {
      const timestamp = nowIso();
      await table().bulkPut(records.map((record) => schema.parse({ ...record, updatedAt: timestamp })));
      if (tableName !== 'settings' && records.length > 0) await markDataChanged();
    },
    async update(id, changes) {
      const existing = await table().get(id);
      if (!existing) return undefined;
      return put({ ...existing, ...changes });
    },
    async remove(id) {
      const existing = await table().get(id);
      if (existing) await put({ ...existing, deletedAt: nowIso() });
    },
    async restore(id) {
      const existing = await table().get(id);
      if (existing) await put({ ...existing, deletedAt: null });
    },
    async purge(id) {
      await table().delete(id);
    },
  };
}
