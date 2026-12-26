// Dawn: who died and why, confirm or change, a death story, then Start the day (spec section 8, Dawn).
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import type { DeathStory } from '../../data/schemas/content';
import type { EngineEvent } from '../../rules/events';
import { dawnSummary, startDayEvents } from '../../rules/night/dawn';
import { livingPlayers } from '../../rules/status/players';
import type { GameState } from '../../rules/types';
import { fillBlanks } from '../../utils/blanks';
import { joinNames } from '../../utils/text';
import { nowIso, timeAgo } from '../../utils/time';
import { Button } from '../../ui/components/Button';
import styles from './night.module.css';
import { none } from '../../utils/empty';

function storyKind(deaths: number, revived: number): DeathStory['when'] {
  if (revived > 0) return 'revived';
  if (deaths === 0) return 'none';
  return deaths === 1 ? 'one' : 'many';
}

/** Stories of the right kind, least recently used first. */
function rankStories(stories: DeathStory[], kind: DeathStory['when']): DeathStory[] {
  return stories
    .filter((story) => story.when === kind && !story.hidden)
    .sort((first, second) => Number(second.favorite) - Number(first.favorite) || (first.lastUsedAt ?? '').localeCompare(second.lastUsedAt ?? ''));
}

export function DawnPanel({ state, night, dispatch, onDayStarted }: { state: GameState; night: number; dispatch(events: readonly EngineEvent[]): Promise<void>; onDayStarted(): void }) {
  const summary = dawnSummary(state, night);
  const stories = useLive(() => repositories.deathStories.list(), []) ?? none;
  const [storyIndex, setStoryIndex] = useState(0);
  const [extraSeat, setExtraSeat] = useState('');
  const confirmed = summary.filter((entry) => entry.confirmed);
  const revivedTonight = state.revivals.filter((revival) => revival.phase.kind === 'night' && revival.phase.number === night);
  const kind = storyKind(confirmed.length, revivedTonight.length);
  const ranked = useMemo(() => rankStories(stories, kind), [stories, kind]);
  const story = ranked.length ? ranked[storyIndex % ranked.length] : undefined;
  const deadNames = confirmed.map((entry) => entry.name);
  const storyText = story
    ? fillBlanks(story.text, {
      dead: deadNames[0],
      'dead list': joinNames(deadNames),
      alive: joinNames(livingPlayers(state).map((player) => player.name)),
      revived: joinNames(revivedTonight.map((revival) => state.players.find((player) => player.seat === revival.seat)?.name ?? '')),
    })
    : '';

  const startDay = async () => {
    if (story) await repositories.deathStories.update(story.id, { lastUsedAt: nowIso() });
    await dispatch(startDayEvents(night));
    onDayStarted();
  };

  return (
    <article className={styles.card} aria-labelledby="dawn-title">
      <h2 className={styles.cardTitle} id="dawn-title">Dawn</h2>
      {summary.length === 0 ? <p className={styles.wake}>Nobody died tonight.</p> : (
        <ul className={styles.dawnList}>
          {summary.map((entry) => (
            <li key={entry.seat}>
              <p><strong>{entry.name}</strong> {entry.confirmed ? 'died.' : entry.dies ? 'dies, unless you decide otherwise.' : 'survives, unless you decide otherwise.'}</p>
              <ul className={styles.reasons}>{entry.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
              {!entry.confirmed && (
                <div className={styles.findingActions}>
                  <Button size="small" tone="danger" onClick={() => void dispatch([{ type: 'death', seat: entry.seat, cause: entry.cause, sourceCharacterId: entry.sourceCharacterId, note: 'Confirmed at dawn' }])}>Mark {entry.name} dead</Button>
                  <Button size="small" onClick={() => void dispatch([{ type: 'survive', seat: entry.seat, reason: 'Storyteller decided at dawn' }, { type: 'acknowledge', key: `dawn:${night}:${entry.seat}` }])}>{entry.name} survives</Button>
                </div>
              )}
              {entry.confirmed && <Button size="small" tone="quiet" onClick={() => void dispatch([{ type: 'revive', seat: entry.seat, reason: 'Corrected at dawn' }])}>{entry.name} did not die</Button>}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.findingActions}>
        <label className={styles.inline}>
          Someone else died{' '}
          <select value={extraSeat} onChange={(event) => setExtraSeat(event.target.value)}>
            <option value="">Choose</option>
            {livingPlayers(state).map((player) => <option key={player.seat} value={player.seat}>{player.name}</option>)}
          </select>
        </label>
        <Button size="small" disabled={extraSeat === ''} onClick={() => void dispatch([{ type: 'death', seat: Number(extraSeat), cause: 'storyteller', note: 'Added at dawn' }]).then(() => setExtraSeat(''))}>Mark dead</Button>
      </div>
      <div className={styles.story}>
        <h3>Death story</h3>
        {story ? (
          <>
            <p className={styles.storyText}>{storyText}</p>
            <p className={styles.small}>{story.lastUsedAt ? `Last used ${timeAgo(story.lastUsedAt)}` : 'Never used'}</p>
            {ranked.length > 1 && <Button size="small" onClick={() => setStoryIndex((value) => value + 1)}>Another one</Button>}
          </>
        ) : <p className={styles.small}>No death stories for this case yet. Add some in Read aloud.</p>}
      </div>
      <div className={styles.buttons}>
        <Button tone="primary" className={styles.done} onClick={() => void startDay()}>Start the day</Button>
      </div>
    </article>
  );
}
