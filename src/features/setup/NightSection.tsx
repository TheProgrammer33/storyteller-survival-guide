// Before people arrive: the checklist, tonight's announcements and the opening theme (spec section 7).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import type { GameNight } from '../../data/schemas/game';
import { checklistTemplate } from '../../data/gameNights';
import { writeSetting } from '../../data/settingsStore';
import { useLive } from '../../data/useLive';
import { nowIso, timeAgo } from '../../utils/time';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import { Section } from '../../ui/components/Section';
import styles from './Setup.module.css';

export function NightSection({ night }: { night: GameNight }) {
  const [open, setOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [templateText, setTemplateText] = useState('');
  const texts = useLive(() => repositories.readAloud.list(), []) ?? [];
  const done = night.checklist.filter((item) => item.done).length;

  const update = (changes: Partial<GameNight>) => void repositories.gameNights.update(night.id, changes);

  const copyLastAnnouncements = async () => {
    const nights = (await repositories.gameNights.list()).filter((other) => other.id !== night.id && other.announcements.trim());
    const last = nights.sort((first, second) => second.date.localeCompare(first.date))[0];
    if (last) update({ announcements: last.announcements });
  };

  const chooseTheme = async (textId: string) => {
    update({ themeTextId: textId || null });
    if (textId) await repositories.readAloud.update(textId, { lastUsedAt: nowIso() });
  };

  return (
    <Section title="Before people arrive" summary={`${done} of ${night.checklist.length} done`} open={open} onToggle={() => setOpen((value) => !value)} done={night.checklist.length > 0 && done === night.checklist.length}>
      <ul className={styles.checklist}>
        {night.checklist.map((item, index) => (
          <li key={`${item.text}-${index}`}>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={item.done}
                onChange={(event) => update({ checklist: night.checklist.map((other, otherIndex) => (otherIndex === index ? { ...other, done: event.target.checked } : other)) })}
              />
              <span className={item.done ? styles.doneText : ''}>{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
      {editingTemplate ? (
        <div className={styles.column}>
          <Field label="Checklist template, one item per line">
            <textarea rows={6} value={templateText} onChange={(event) => setTemplateText(event.target.value)} />
          </Field>
          <div className={styles.row}>
            <Button tone="primary" size="small" onClick={() => void (async () => {
              const items = templateText.split('\n').map((line) => line.trim()).filter(Boolean);
              await writeSetting('checklistTemplate', items);
              update({ checklist: items.map((text) => ({ text, done: night.checklist.find((old) => old.text === text)?.done ?? false })) });
              setEditingTemplate(false);
            })()}>Save template</Button>
            <Button size="small" onClick={() => setEditingTemplate(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <Button size="small" tone="quiet" onClick={() => void checklistTemplate().then((items) => { setTemplateText(items.join('\n')); setEditingTemplate(true); })}>Edit the checklist template</Button>
      )}
      <Field label="Announcements for tonight">
        <textarea rows={3} value={night.announcements} onChange={(event) => update({ announcements: event.target.value })} />
      </Field>
      <div className={styles.row}>
        <Button size="small" onClick={() => void copyLastAnnouncements()}>Copy from last time</Button>
      </div>
      <Field label="Opening theme (from Read aloud)">
        <select value={night.themeTextId ?? ''} onChange={(event) => void chooseTheme(event.target.value)}>
          <option value="">None chosen</option>
          {texts.filter((text) => !text.hidden).map((text) => (
            <option key={text.id} value={text.id}>{text.title} ({text.category}){text.lastUsedAt ? `, used ${timeAgo(text.lastUsedAt)}` : ', never used'}</option>
          ))}
        </select>
      </Field>
    </Section>
  );
}
