// Ending the day: confirm the execution and its effects, nightfall checks, then start the night (spec section 9).
import { useState } from 'react';
import { previewExecution, noExecutionEvents } from '../../rules/day/execution';
import { startNightEvents, todaysChanges } from '../../rules/day/nightfall';
import { aboutToDie } from '../../rules/day/votes';
import type { EngineEvent } from '../../rules/events';
import { nightfallPrompts } from '../../rules/victory';
import type { GameState } from '../../rules/types';
import { Button } from '../../ui/components/Button';
import { PromptCards } from '../game/PromptCards';
import styles from './day.module.css';

export function EndOfDay({ state, day, dispatch, onNight }: { state: GameState; day: number; dispatch(events: readonly EngineEvent[]): Promise<void>; onNight(): void }) {
  const [open, setOpen] = useState(false);
  const block = aboutToDie(state, day);
  const executed = state.executions[day];
  if (!open) return <section className={styles.panel}><Button tone="primary" onClick={() => setOpen(true)}>End the day</Button></section>;
  const preview = block.seat !== null && !executed ? previewExecution(state, day, block.seat) : null;
  const name = block.seat !== null ? state.players.find((player) => player.seat === block.seat)?.name ?? '?' : '';
  const prompts = executed ? nightfallPrompts(state, day) : [];
  return (
    <section className={[styles.panel, styles.endDay].join(' ')} aria-label="End of day">
      <h3>End of day {day}</h3>
      {!executed && (
        preview ? (
          <>
            <p><strong>{name} is about to die</strong> with {block.voteCount} votes. {preview.check.dies ? `${name} dies.` : `${name} does not die.`}</p>
            {preview.check.reasons.length > 0 && <ul className={styles.reasons}>{preview.check.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
            {preview.consequences.length > 0 && <><p>What follows:</p><ul className={styles.reasons}>{preview.consequences.map((line) => <li key={line}>{line}</li>)}</ul></>}
            <div className={styles.row}>
              <Button tone="danger" onClick={() => void dispatch(preview.events.dies)}>Execute {name}</Button>
              <Button onClick={() => void dispatch(preview.events.survives)}>{name} survives the execution</Button>
              <Button tone="quiet" onClick={() => void dispatch(noExecutionEvents(day))}>No execution</Button>
            </div>
          </>
        ) : (
          <>
            <p>{block.tied ? 'The vote is tied, so nobody is executed.' : 'Nobody is about to die.'}</p>
            <Button onClick={() => void dispatch(noExecutionEvents(day))}>Confirm: no execution</Button>
          </>
        )
      )}
      {executed && (
        <>
          <p className={styles.small}>Today: {todaysChanges(state, day).join(' ') || 'Nothing changed.'}</p>
          <PromptCards prompts={prompts} dispatch={dispatch} />
          <div className={styles.row}>
            <Button tone="primary" onClick={() => void dispatch(startNightEvents(day)).then(onNight)}>Start the night</Button>
          </div>
        </>
      )}
    </section>
  );
}
