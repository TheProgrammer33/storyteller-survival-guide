// Prompts the engine raises (a death reaction, a possible win). Nothing happens without a click (spec section 11).
import type { Prompt } from '../../rules/characters/types';
import type { EngineEvent } from '../../rules/events';
import { Button } from '../../ui/components/Button';
import styles from './game.module.css';

export function PromptCards({ prompts, dispatch }: { prompts: Prompt[]; dispatch(events: readonly EngineEvent[]): Promise<void> }) {
  if (!prompts.length) return null;
  return (
    <div className={styles.prompts} aria-label="Things to check">
      {prompts.map((prompt) => (
        <div key={prompt.key} className={[styles.prompt, prompt.tone === 'death' ? styles.promptDeath : ''].join(' ')} role="alert">
          <p><strong>{prompt.title}</strong> {prompt.text}</p>
          {prompt.reasons.length > 0 && <ul className={styles.reasons}>{prompt.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
          <div className={styles.actions}>
            {prompt.actions.map((action) => (
              <Button key={action.label} size="small" tone={action.tone === 'danger' ? 'danger' : action.tone === 'primary' ? 'primary' : 'normal'} onClick={() => void dispatch([...action.events, { type: 'acknowledge', key: prompt.key }])}>
                {action.label}
              </Button>
            ))}
            <Button size="small" tone="quiet" onClick={() => void dispatch([{ type: 'acknowledge', key: prompt.key }])}>Dismiss</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
