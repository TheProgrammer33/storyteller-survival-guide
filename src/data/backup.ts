// Backups: download everything, restore (merge or replace), and automatic dated backups to a chosen folder
// through the File System Access API (spec section 15).
import { z } from 'zod';
import { siteInfo } from '../config/site';
import { tuning } from '../config/tuning';
import { nowIso, todayDate } from '../utils/time';
import { allTableNames, getDatabase, type TableName } from './database';
import { migrateRecord } from './migrations';
import { recordSchemaVersion } from './schemas/base';
import { readSetting, writeSetting } from './settingsStore';

export const backupFormat = 'storyteller-site-backup';

const backupFileSchema = z.object({
  format: z.literal(backupFormat),
  version: z.literal(1),
  exportedAt: z.string(),
  schemaVersion: z.number().int(),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
});
export type BackupFile = z.infer<typeof backupFileSchema>;

interface EncodedBlob {
  __blob: true;
  type: string;
  base64: string;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function base64ToBlob(base64: string, type: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type });
}

/** Settings that only make sense on this computer and are not backed up. */
const localOnlySettingKeys = new Set(['backupFolder']);

/** Builds a backup of every table. Audio files are included only when asked (they can be large). */
export async function createBackup(options: { includeAudio?: boolean } = {}): Promise<BackupFile> {
  const database = getDatabase();
  const tables: BackupFile['tables'] = {};
  for (const name of allTableNames) {
    if (name === 'audioTracks' && !options.includeAudio) {
      tables[name] = [];
      continue;
    }
    const rows = (await database[name].toArray()) as unknown as Record<string, unknown>[];
    const encoded: Record<string, unknown>[] = [];
    for (const row of rows) {
      if (name === 'settings' && localOnlySettingKeys.has(String(row.key))) continue;
      if (name === 'audioTracks' && row.bytes instanceof Blob) {
        const blob: EncodedBlob = { __blob: true, type: row.bytes.type, base64: await blobToBase64(row.bytes) };
        encoded.push({ ...row, bytes: blob });
      } else {
        encoded.push(row);
      }
    }
    tables[name] = encoded;
  }
  return { format: backupFormat, version: 1, exportedAt: nowIso(), schemaVersion: recordSchemaVersion, tables };
}

export function backupFileName(date = new Date()): string {
  const stamp = date.toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `${siteInfo.slug}-backup-${stamp}.json`;
}

export function backupToText(backup: BackupFile): string {
  return JSON.stringify(backup);
}

/** Reads a backup file, checking its shape. */
export function parseBackup(text: string): BackupFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const parsed = backupFileSchema.safeParse(json);
  if (!parsed.success) throw new Error('This is not a backup made by this site.');
  return parsed.data;
}

function decodeRow(row: Record<string, unknown>): Record<string, unknown> {
  const bytes = row.bytes as EncodedBlob | undefined;
  if (bytes && typeof bytes === 'object' && bytes.__blob) return { ...row, bytes: base64ToBlob(bytes.base64, bytes.type) };
  return row;
}

export interface RestoreSummary {
  table: TableName;
  incoming: number;
  written: number;
}

/**
 * Restores a backup. Always saves a backup of what is here first (returned, so the UI can offer it as a download
 * and it also goes to the backup folder if one is set). "merge" keeps the newer copy of each record by updatedAt;
 * "replace" clears every table first.
 */
export async function restoreBackup(backup: BackupFile, mode: 'merge' | 'replace'): Promise<{ summary: RestoreSummary[]; before: BackupFile }> {
  const before = await createBackup({ includeAudio: true });
  await writeBackupToFolder(before, 'before-restore').catch(() => undefined);
  const database = getDatabase();
  const summary: RestoreSummary[] = [];
  await database.transaction('rw', allTableNames.map((name) => database[name]), async () => {
    for (const name of allTableNames) {
      const table = database[name] as unknown as { clear(): Promise<void>; get(id: string): Promise<Record<string, unknown> | undefined>; put(row: unknown): Promise<unknown> };
      const incoming = (backup.tables[name] ?? []).map((row) => decodeRow(migrateRecord(row, name)));
      if (mode === 'replace') await table.clear();
      let written = 0;
      for (const row of incoming) {
        if (name === 'settings' && localOnlySettingKeys.has(String(row.key))) continue;
        if (mode === 'merge') {
          const existing = await table.get(String(row.id));
          if (existing && String(existing.updatedAt) >= String(row.updatedAt)) continue;
        }
        await table.put(row);
        written += 1;
      }
      summary.push({ table: name, incoming: incoming.length, written });
    }
  });
  return { summary, before };
}

/** Starts a browser download of a text file. */
export function downloadText(fileName: string, text: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---- Automatic backups to a folder ---------------------------------------------------------------------------

interface DirectoryHandle {
  name: string;
  queryPermission?(options: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission?(options: { mode: 'readwrite' }): Promise<PermissionState>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{ createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }> }>;
  removeEntry(name: string): Promise<void>;
  entries(): AsyncIterable<[string, { kind: string }]>;
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: { id?: string; mode?: 'readwrite' }) => Promise<DirectoryHandle>;
  }
}

/** True if this browser can write backups to a folder (Chrome on ChromeOS and Windows). */
export function folderBackupSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

async function storedFolder(): Promise<DirectoryHandle | undefined> {
  const record = await getDatabase().settings.where('key').equals('backupFolder').first();
  return (record?.value as DirectoryHandle | undefined) ?? undefined;
}

/** Asks the owner to pick the backup folder once. The handle is kept in IndexedDB. */
export async function chooseBackupFolder(): Promise<string> {
  if (!window.showDirectoryPicker) throw new Error('This browser cannot save backups to a folder. Use "Download everything" instead.');
  const handle = await window.showDirectoryPicker({ id: 'storyteller-backups', mode: 'readwrite' });
  const database = getDatabase();
  const existing = await database.settings.where('key').equals('backupFolder').first();
  const timestamp = nowIso();
  await database.settings.put({
    id: existing?.id ?? 'backup-folder', key: 'backupFolder', value: handle, createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp, deletedAt: null, schemaVersion: recordSchemaVersion,
  });
  return handle.name;
}

export type FolderState = { kind: 'none' } | { kind: 'ready'; name: string } | { kind: 'needs-permission'; name: string };

/** Whether a folder is set and whether the browser still lets us write to it. */
export async function backupFolderState(): Promise<FolderState> {
  const handle = await storedFolder();
  if (!handle) return { kind: 'none' };
  const permission = (await handle.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
  return permission === 'granted' ? { kind: 'ready', name: handle.name } : { kind: 'needs-permission', name: handle.name };
}

/** Asks the browser for folder permission again. Must be called from a click. */
export async function regrantBackupFolder(): Promise<boolean> {
  const handle = await storedFolder();
  if (!handle?.requestPermission) return false;
  return (await handle.requestPermission({ mode: 'readwrite' })) === 'granted';
}

/**
 * Writes a dated backup into the folder and keeps only the newest ones (tuning.backupsToKeep).
 * Returns 'needs-permission' instead of failing silently, so the UI can show a gentle prompt.
 */
export async function writeBackupToFolder(backup?: BackupFile, label = 'auto'): Promise<'written' | 'no-folder' | 'needs-permission'> {
  const handle = await storedFolder();
  if (!handle) return 'no-folder';
  const permission = (await handle.queryPermission?.({ mode: 'readwrite' })) ?? 'granted';
  if (permission !== 'granted') return 'needs-permission';
  const data = backup ?? (await createBackup());
  const name = backupFileName().replace('-backup-', `-backup-${label}-`);
  const file = await handle.getFileHandle(name, { create: true });
  const writable = await file.createWritable();
  await writable.write(backupToText(data));
  await writable.close();
  const names: string[] = [];
  for await (const [entryName, entry] of handle.entries()) {
    if (entry.kind === 'file' && entryName.startsWith(`${siteInfo.slug}-backup-`) && entryName.endsWith('.json')) names.push(entryName);
  }
  const stamp = (fileName: string): string => /(\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2})\.json$/.exec(fileName)?.[1] ?? '';
  const byDate = names.sort((first, second) => stamp(second).localeCompare(stamp(first)));
  for (const old of byDate.slice(tuning.backupsToKeep)) await handle.removeEntry(old);
  await writeSetting('lastBackupAt', nowIso());
  return 'written';
}

/** Once on each day of use: writes the day's backup if a folder is set and today's is not done. */
export async function dailyBackupIfDue(): Promise<'written' | 'no-folder' | 'needs-permission' | 'not-due'> {
  const today = todayDate();
  if ((await readSetting('lastAutoBackupDate')) === today) return 'not-due';
  const result = await writeBackupToFolder(undefined, 'daily');
  if (result === 'written') await writeSetting('lastAutoBackupDate', today);
  return result;
}

/** Marks a manual download as a backup. */
export async function noteManualBackup(): Promise<void> {
  await writeSetting('lastBackupAt', nowIso());
}

/** True when there has been no backup for 30 days and data has changed since the last one. */
export function backupReminderDue(lastBackupAt: string | null, lastDataChangeAt: string | null, now = new Date()): boolean {
  if (!lastDataChangeAt) return false;
  if (!lastBackupAt) return true;
  const days = (now.getTime() - new Date(lastBackupAt).getTime()) / 86_400_000;
  return days >= tuning.backupReminderDays && lastDataChangeAt > lastBackupAt;
}

/** Asks the browser to keep this site's storage (spec section 15, Saving). */
export async function requestPersistentStorage(): Promise<boolean> {
  if (await readSetting('persistRequested')) return (await navigator.storage?.persisted?.()) ?? false;
  const granted = (await navigator.storage?.persist?.()) ?? false;
  await writeSetting('persistRequested', true);
  return granted;
}
