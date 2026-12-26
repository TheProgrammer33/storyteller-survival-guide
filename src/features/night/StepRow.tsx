// One line in tonight's list: finished steps are soft with a tick and a short result; later ones are a preview.
import type { NightStep } from '../../rules/night/nightStep';
import type { StepRecord } from '../../rules/types';
import styles from './night.module.css';

const previews: Record<string, string> = {
  dawn: 'Tell the story',
  dusk: 'Players close their eyes',
  gossip: 'Was it true?',
  minioninfo: 'Show the Demon',
  demoninfo: 'Minions and bluffs',
};

export function StepRow({ step, record, onOpen, onReopen, onMove }: {
  step: NightStep;
  record: StepRecord | undefined;
  onOpen(): void;
  onReopen(): void;
  onMove?(direction: -1 | 1): void;
}) {
  const done = Boolean(record);
  const right = record ? (record.status === 'skipped' ? record.result || 'Skipped' : record.result) : step.greyedReason ?? (!step.wakes && step.seat !== null ? 'Does not wake' : previews[step.actingAs ?? step.entryId] ?? '');
  return (
    <div className={[styles.row, done ? styles.rowDone : '', step.greyedReason && !done ? styles.rowGrey : ''].join(' ')}>
      <button
        type="button"
        className={styles.rowButton}
        onClick={done ? onReopen : onOpen}
        aria-label={`${step.title}${step.playerName ? `, ${step.playerName}` : ''}. ${done ? `Done: ${right}. Select to redo.` : right ? `${right}. Select to open.` : 'Select to open.'}`}
      >
        <span className={styles.tick} aria-hidden="true">{done ? (record?.status === 'skipped' ? '–' : '✓') : ''}</span>
        <span className={styles.rowTitle}><strong>{step.title}</strong>{step.playerName ? `, ${step.playerName}` : ''}</span>
        <span className={styles.rowResult}>{right}</span>
      </button>
      {onMove && !done && (
        <span className={styles.move}>
          <button type="button" onClick={() => onMove(-1)} aria-label={`Move ${step.title} earlier`}>↑</button>
          <button type="button" onClick={() => onMove(1)} aria-label={`Move ${step.title} later`}>↓</button>
        </span>
      )}
    </div>
  );
}
