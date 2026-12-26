// The day timer card: Start/Pause, +1 and +2 minutes, Ring bell now, then group talk (spec section 9, Timer).
import { formatClock } from '../../utils/time';
import { Button } from '../../ui/components/Button';
import { TurnOnSound } from '../sound/TurnOnSound';
import { useTimer } from './TimerContext';
import styles from './day.module.css';

export function TimerCard({ onNominations }: { onNominations(): void }) {
  const timer = useTimer();
  return (
    <section className={styles.timer} aria-label="Day timer">
      <div className={styles.timerTop}>
        <p className={styles.timerLabel}>{timer.kind === 'day' ? 'Day timer' : 'Group talk'}</p>
        <p className={[styles.clock, timer.remaining <= 30 && timer.running ? styles.clockLow : ''].join(' ')} role="timer" aria-live="off">{formatClock(timer.remaining)}</p>
      </div>
      <div className={styles.timerButtons}>
        <Button tone="primary" onClick={timer.toggle} aria-keyshortcuts="Space" disabled={timer.remaining <= 0}>{timer.running ? 'Pause' : timer.remaining < timer.total ? 'Resume' : 'Start'}</Button>
        <Button onClick={() => timer.add(60)}>+1 minute</Button>
        <Button onClick={() => timer.add(120)}>+2 minutes</Button>
        <Button onClick={timer.ringNow}>Ring bell now</Button>
        <TurnOnSound />
      </div>
      {timer.finished && (
        <div className={styles.timerButtons}>
          {timer.kind === 'day' && <Button onClick={() => timer.reset('talk', undefined, true)}>Start group talk</Button>}
          <Button tone="primary" onClick={onNominations}>Go to nominations</Button>
          <Button tone="quiet" onClick={() => timer.reset('day')}>Reset timer</Button>
        </div>
      )}
    </section>
  );
}
