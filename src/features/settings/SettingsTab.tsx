// The Settings page: its layout plus the small look, timer, sound and practice game cards (spec sections 6 and 15).
import { repositories } from '../../data/repositories';
import { createPracticeGame } from '../../data/sampleGame';
import { writeSetting, useSettings } from '../../data/settingsStore';
import { useLive } from '../../data/useLive';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import { useSound } from '../sound/SoundContext';
import styles from './settings.module.css';
import { AboutCard as About } from './AboutCard';
import { BackupCard as Backup } from './BackupCard';
import { HelpCard as Help } from './HelpCard';
import { Card } from './SettingsCard';
import { StarterImportCard as StarterImport } from './StarterImportCard';

export default function SettingsTab(_props: { detail: string[] }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <a href={routeHash('setup')}>← Back to the book</a>
      </header>
      <div className={styles.columns}>
        <div className={styles.column}>
          <Look />
          <Timers />
          <Sounds />
          <Help />
        </div>
        <div className={styles.column}>
          <Backup />
          <StarterImport />
          <Practice />
          <About />
        </div>
      </div>
    </div>
  );
}

function Look() {
  const settings = useSettings();
  return (
    <Card title="Look">
      <fieldset className={styles.radios}>
        <legend>Theme</legend>
        {([['light', 'Light'], ['dark', 'Dark'], ['follow-game', 'Dark at night, light by day']] as const).map(([value, label]) => (
          <label key={value}><input type="radio" name="theme" checked={settings.theme === value} onChange={() => void writeSetting('theme', value)} /> {label}</label>
        ))}
      </fieldset>
    </Card>
  );
}

function Timers() {
  const settings = useSettings();
  const minutes = (seconds: number) => Math.round((seconds / 60) * 10) / 10;
  return (
    <Card title="Timers">
      <div className={styles.row}>
        <Field label="Day timer (minutes)" inline><input type="number" min={1} max={30} step={0.5} value={minutes(settings.dayTimerSeconds)} onChange={(event) => { const value = Number(event.target.value); if (value > 0) void writeSetting('dayTimerSeconds', Math.round(value * 60)); }} /></Field>
        <Field label="Group talk (minutes)" inline><input type="number" min={0.5} max={15} step={0.5} value={minutes(settings.talkTimerSeconds)} onChange={(event) => { const value = Number(event.target.value); if (value > 0) void writeSetting('talkTimerSeconds', Math.round(value * 60)); }} /></Field>
      </div>
    </Card>
  );
}

const slotLabels = { day: 'Day sound', night: 'Night sound', bell: 'Bell' } as const;
const volumeKeys = { day: 'dayVolume', night: 'nightVolume', bell: 'bellVolume' } as const;

function Sounds() {
  const settings = useSettings();
  const sound = useSound();
  const announce = useAnnounce();
  const tracks = useLive(() => repositories.audioTracks.list(), []) ?? [];
  const upload = async (slot: keyof typeof slotLabels, file: File) => {
    const existing = tracks.find((track) => track.slot === slot);
    if (existing) await repositories.audioTracks.purge(existing.id);
    await repositories.audioTracks.create({ slot, fileName: file.name, mimeType: file.type || 'audio/mpeg', bytes: file });
    announce(`${slotLabels[slot]} set to ${file.name}.`);
  };
  return (
    <Card title="Sound">
      <p className={styles.small}>Your files stay in this browser. They are never uploaded or committed. Until you add your own, simple bundled sounds play.</p>
      {(['day', 'night', 'bell'] as const).map((slot) => {
        const track = tracks.find((candidate) => candidate.slot === slot);
        return (
          <div key={slot} className={styles.soundRow}>
            <strong>{slotLabels[slot]}</strong>
            <span className={`${styles.small} ${styles.soundName}`}>{track ? track.fileName : 'Bundled sound'}</span>
            <label className={styles.volume}>Volume <input type="range" min={0} max={1} step={0.05} value={settings[volumeKeys[slot]]} onChange={(event) => void writeSetting(volumeKeys[slot], Number(event.target.value))} /></label>
            <Button size="small" onClick={() => void sound.unlock().then(() => sound.test(slot))}>Test</Button>
            <label className={styles.fileButton}>Choose file<input type="file" accept="audio/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(slot, file); event.target.value = ''; }} /></label>
            {track && <Button size="small" tone="quiet" onClick={() => void repositories.audioTracks.purge(track.id)}>Use bundled</Button>}
          </div>
        );
      })}
    </Card>
  );
}

function Practice() {
  const announce = useAnnounce();
  return (
    <Card title="Practice game">
      <p className={styles.small}>Creates the worked example from the spec: a 9-player Bad Moon Rising game with made-up names, ready on the first night. Useful for trying things out.</p>
      <Button onClick={() => void createPracticeGame().then(() => { announce('Practice game ready.'); window.location.hash = routeHash('night'); })}>Start a practice game</Button>
    </Card>
  );
}
