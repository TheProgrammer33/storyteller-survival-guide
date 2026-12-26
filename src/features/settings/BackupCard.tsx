// The Settings card for backups: folder, download and restore (spec section 15).
import { useEffect, useRef, useState } from 'react';
import {
  backupFileName, backupFolderState, backupReminderDue, backupToText, chooseBackupFolder, createBackup, downloadText, folderBackupSupported, noteManualBackup, parseBackup, regrantBackupFolder, restoreBackup, writeBackupToFolder, type BackupFile, type FolderState, type RestoreSummary,
} from '../../data/backup';
import { useSettings } from '../../data/settingsStore';
import { useAnnounce } from '../../app/announce';
import { timeAgo } from '../../utils/time';
import { Button } from '../../ui/components/Button';
import styles from './settings.module.css';
import { Card } from './SettingsCard';

export function BackupCard() {
  const settings = useSettings();
  const announce = useAnnounce();
  const [folder, setFolder] = useState<FolderState>({ kind: 'none' });
  const [includeAudio, setIncludeAudio] = useState(false);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [summary, setSummary] = useState<RestoreSummary[] | null>(null);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => { void backupFolderState().then(setFolder); }, []);

  const download = async () => {
    const backup = await createBackup({ includeAudio });
    downloadText(backupFileName(), backupToText(backup));
    await noteManualBackup();
    announce('Backup downloaded.');
  };
  const choose = async () => {
    try {
      const name = await chooseBackupFolder();
      setFolder({ kind: 'ready', name });
      const result = await writeBackupToFolder(undefined, 'first');
      announce(result === 'written' ? `Backups will go to ${name}.` : 'Folder chosen.');
    } catch (problem) {
      if (problem instanceof Error && problem.name !== 'AbortError') setError(problem.message);
    }
  };
  const regrant = async () => {
    if (await regrantBackupFolder()) {
      setFolder(await backupFolderState());
      await writeBackupToFolder(undefined, 'auto');
      announce('Backups are working again.');
    }
  };
  const readFile = async (file: File) => {
    try {
      setPending(parseBackup(await file.text()));
      setError('');
      setSummary(null);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'That file could not be read.');
    }
  };
  const restore = async (mode: 'merge' | 'replace') => {
    if (!pending) return;
    const result = await restoreBackup(pending, mode);
    downloadText(backupFileName(new Date()).replace('.json', '-before-restore.json'), backupToText(result.before));
    setSummary(result.summary);
    setPending(null);
    announce('Restored. A backup of what was here before was downloaded first.');
  };
  const reminder = backupReminderDue(settings.lastBackupAt, settings.lastDataChangeAt);

  return (
    <Card title="Backup">
      <p>Last backup: <strong>{settings.lastBackupAt ? timeAgo(settings.lastBackupAt) : 'never'}</strong></p>
      {reminder && (
        <p className={styles.warning}>
          {settings.lastBackupAt ? 'It has been more than 30 days since your last backup, and your data has changed.' : 'You have not made a backup yet.'} Download a backup or choose a backup folder.
        </p>
      )}
      {folderBackupSupported() ? (
        <div className={styles.block}>
          {folder.kind === 'none' && <><p className={styles.small}>Choose a folder once, and a dated backup is written at the end of each game and once on each day you use the site. The newest 30 are kept.</p><Button onClick={() => void choose()}>Choose backup folder</Button></>}
          {folder.kind === 'ready' && <p>Automatic backups go to <strong>{folder.name}</strong>. <Button size="small" tone="quiet" onClick={() => void choose()}>Change</Button></p>}
          {folder.kind === 'needs-permission' && (
            <p className={styles.warning}>The browser needs your permission again to write backups to <strong>{folder.name}</strong>. <Button size="small" tone="primary" onClick={() => void regrant()}>Allow backups</Button></p>
          )}
        </div>
      ) : <p className={styles.small}>This browser can't write to a folder automatically. Use "Download everything" regularly.</p>}
      <div className={styles.row}>
        <Button tone="primary" onClick={() => void download()}>Download everything</Button>
        <label className={styles.small}><input type="checkbox" checked={includeAudio} onChange={(event) => setIncludeAudio(event.target.checked)} /> Include sound files</label>
      </div>
      <div className={styles.row}>
        <Button onClick={() => fileInput.current?.click()}>Restore from file</Button>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void readFile(file); event.target.value = ''; }} />
      </div>
      {error && <p className={styles.warning} role="alert">{error}</p>}
      {pending && (
        <div className={styles.block}>
          <p>Backup from {new Date(pending.exportedAt).toLocaleString()}. A backup of what is here now is saved first.</p>
          <div className={styles.row}>
            <Button tone="primary" onClick={() => void restore('merge')}>Merge: keep the newer of each</Button>
            <Button tone="danger" onClick={() => void restore('replace')}>Replace everything here</Button>
            <Button tone="quiet" onClick={() => setPending(null)}>Cancel</Button>
          </div>
        </div>
      )}
      {summary && <p className={styles.small}>Restored {summary.reduce((total, row) => total + row.written, 0)} records.</p>}
      <p className={styles.small}>Moving to another computer: download here, then restore there.</p>
    </Card>
  );
}
