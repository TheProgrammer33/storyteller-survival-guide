// The Settings card that previews and imports the owner's starter data (spec section 15).
import { useRef, useState } from 'react';
import {
  applyStarterImport, parseStarterFile, planStarterImport, previewStarterImport, type ImportPlan, type PreviewRow,
} from '../../data/starterImport';
import { useAnnounce } from '../../app/announce';
import { Button } from '../../ui/components/Button';
import styles from './settings.module.css';
import { Card } from './SettingsCard';

export function StarterImportCard() {
  const announce = useAnnounce();
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const readFile = async (file: File) => {
    try {
      const nextPlan = planStarterImport(parseStarterFile(await file.text()));
      setPlan(nextPlan);
      setPreview(await previewStarterImport(nextPlan));
      setError('');
    } catch (problem) {
      setPlan(null);
      setError(problem instanceof Error ? problem.message : 'That file could not be read.');
    }
  };
  const apply = async () => {
    if (!plan) return;
    const result = await applyStarterImport(plan);
    announce(`Imported ${result.added} new items. ${result.skipped} were already here.`);
    setPlan(null);
  };
  return (
    <Card title="Import starter data">
      <p className={styles.small}>Load your starter-data.json: sets, scripts, house characters, speeches, death stories, checklists, penalties and character reminders. Past games are not imported; history starts with the first game you record here. Importing twice adds nothing twice.</p>
      <Button onClick={() => fileInput.current?.click()}>Choose starter file</Button>
      <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void readFile(file); event.target.value = ''; }} />
      {error && <p className={styles.warning} role="alert">{error}</p>}
      {plan && (
        <div className={styles.block}>
          <table className={styles.table}>
            <thead><tr><th>What</th><th>In the file</th><th>Already here</th></tr></thead>
            <tbody>
              {preview.map((row) => <tr key={row.label}><td>{row.label}</td><td>{row.total}</td><td>{row.alreadyThere}</td></tr>)}
            </tbody>
          </table>
          {plan.skippedGames > 0 && <p className={styles.small}>{plan.skippedGames} past games in this file will be skipped.</p>}
          <div className={styles.row}>
            <Button tone="primary" onClick={() => void apply()}>Import</Button>
            <Button tone="quiet" onClick={() => setPlan(null)}>Cancel</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
