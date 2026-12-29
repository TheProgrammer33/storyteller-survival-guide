// Death stories for one kind of night (nobody died, one, several, someone came back): add, edit, hide and delete
// (spec section 13).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import type { DeathStory } from '../../data/schemas/content';
import { timeAgo } from '../../utils/time';
import { Button } from '../../ui/components/Button';
import { ConfirmDelete } from '../../ui/components/ConfirmDelete';
import { Field } from '../../ui/components/Field';
import styles from './readAloud.module.css';

export const deathLabels: Record<DeathStory['when'], string> = { none: 'Nobody died', one: 'One died', many: 'Several died', revived: 'Someone came back' };

export function DeathStories({ kind, stories }: { kind: DeathStory['when']; stories: DeathStory[] }) {
  const [adding, setAdding] = useState('');
  const sorted = [...stories].sort((first, second) => (first.lastUsedAt ?? '').localeCompare(second.lastUsedAt ?? ''));
  return (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Death stories: {deathLabels[kind].toLowerCase()}</h2>
      <p className={styles.small}>Least recently used first. Dawn offers these automatically.</p>
      <ul className={styles.stories}>
        {sorted.map((story) => <StoryRow key={story.id} story={story} />)}
      </ul>
      <Field label="Add a story"><textarea rows={3} value={adding} onChange={(event) => setAdding(event.target.value)} /></Field>
      <Button size="small" disabled={!adding.trim()} onClick={() => void repositories.deathStories.create({ when: kind, text: adding.trim(), source: 'owner', hidden: false, favorite: false, lastUsedAt: null, needsReview: [] }).then(() => setAdding(''))}>Add</Button>
    </div>
  );
}

function StoryRow({ story }: { story: DeathStory }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(story.text);
  return (
    <li>
      {editing ? <textarea rows={3} value={text} onChange={(event) => setText(event.target.value)} aria-label="Story text" /> : <p className={styles.story}>{story.favorite ? '★ ' : ''}{story.text}</p>}
      <div className={styles.row}>
        <span className={styles.small}>{story.lastUsedAt ? `Used ${timeAgo(story.lastUsedAt)}` : 'Never used'}{story.hidden ? ' · hidden' : ''}</span>
        {editing
          ? <><Button size="small" tone="primary" onClick={() => void repositories.deathStories.update(story.id, { text }).then(() => setEditing(false))}>Save</Button><Button size="small" onClick={() => setEditing(false)}>Cancel</Button></>
          : <Button size="small" tone="quiet" onClick={() => setEditing(true)}>Edit</Button>}
        <Button size="small" tone="quiet" onClick={() => void repositories.deathStories.update(story.id, { favorite: !story.favorite })}>{story.favorite ? 'Unfavorite' : 'Favorite'}</Button>
        <Button size="small" tone="quiet" onClick={() => void repositories.deathStories.update(story.id, { hidden: !story.hidden })}>{story.hidden ? 'Show again' : 'Hide'}</Button>
        <ConfirmDelete what="this story" onDelete={() => void repositories.deathStories.remove(story.id)} />
      </div>
    </li>
  );
}
