// Read aloud: speeches, themes and teaching guides in large type, a queue for tonight, blanks filled from the game,
// and death stories (spec section 13). Everything can be edited, added, hidden and favorited.
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import { deathStoryKinds, type DeathStory, type ReadAloudText } from '../../data/schemas/content';
import { looseRuleNote, looseRuleSentence } from '../../data/starterImport';
import { useLive } from '../../data/useLive';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { isLiving } from '../../rules/status/players';
import { blanksIn, fillBlanks, type BlankValues } from '../../utils/blanks';
import { joinNames, searchable } from '../../utils/text';
import { nowIso, timeAgo } from '../../utils/time';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import { ReviewNote } from '../../ui/components/ReviewNote';
import { useGame } from '../game/GameContext';
import styles from './readAloud.module.css';
import { none } from '../../utils/empty';

const deathLabels: Record<DeathStory['when'], string> = { none: 'Nobody died', one: 'One died', many: 'Several died', revived: 'Someone came back' };
const deathCategory = 'Death stories';

export default function ReadAloudTab({ detail }: { detail: string[] }) {
  const texts = useLive(() => repositories.readAloud.list(), []) ?? none;
  const stories = useLive(() => repositories.deathStories.list(), []) ?? [];
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const selectedId = detail[0] ?? null;
  const search = searchable(query);
  const categories = useMemo(() => [...new Set(texts.map((text) => text.category))], [texts]);
  const visible = texts.filter((text) => (showHidden || !text.hidden) && (!search || searchable(`${text.title} ${text.text}`).includes(search)));
  const queue = texts.filter((text) => text.queuedFor === 'tonight');
  const open = (id: string) => { window.location.hash = routeHash('read', id); };

  const addText = async () => {
    const record = await repositories.readAloud.create({ category: 'Before the game', title: 'New text', text: '', source: 'owner', hidden: false, favorite: false, lastUsedAt: null, queuedFor: null, needsReview: [] });
    window.location.hash = routeHash('read', record.id, 'edit');
  };

  const left = (
    <div className={styles.left}>
      <h1 className={styles.title}>Read aloud</h1>
      <div className={styles.row}>
        <input type="search" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search texts" />
        <Button size="small" onClick={() => void addText()}>Add a text</Button>
      </div>
      <label className={styles.small}><input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)} /> Show hidden texts</label>
      {queue.length > 0 && (
        <section>
          <h2 className={styles.group}>Tonight's queue</h2>
          <ol className={styles.list}>{queue.map((text) => <TextLink key={text.id} text={text} selected={selectedId === text.id} onOpen={open} />)}</ol>
        </section>
      )}
      {categories.map((category) => {
        const inCategory = visible.filter((text) => text.category === category).sort((first, second) => Number(second.favorite) - Number(first.favorite));
        if (!inCategory.length) return null;
        return (
          <section key={category}>
            <h2 className={styles.group}>{category}</h2>
            <ul className={styles.list}>{inCategory.map((text) => <TextLink key={text.id} text={text} selected={selectedId === text.id} onOpen={open} />)}</ul>
          </section>
        );
      })}
      <section>
        <h2 className={styles.group}>{deathCategory}</h2>
        <ul className={styles.list}>
          {deathStoryKinds.map((kind) => (
            <li key={kind}><button type="button" className={styles.link} aria-current={selectedId === `death-${kind}`} onClick={() => open(`death-${kind}`)}>{deathLabels[kind]} ({stories.filter((story) => story.when === kind && (showHidden || !story.hidden)).length})</button></li>
          ))}
        </ul>
      </section>
    </div>
  );

  const deathKind = selectedId?.startsWith('death-') ? (selectedId.slice(6) as DeathStory['when']) : null;
  const selected = texts.find((text) => text.id === selectedId);
  const right = deathKind && deathStoryKinds.includes(deathKind)
    ? <DeathStories kind={deathKind} stories={stories.filter((story) => story.when === deathKind && (showHidden || !story.hidden))} />
    : selected ? <TextView key={selected.id} text={selected} categories={categories} editing={detail[1] === 'edit'} />
      : (
        <div className={styles.detail}>
          <h2 className={styles.heading}>Choose something to read</h2>
          <p>Pick a text on the left. It opens in large type for reading while standing. Blanks such as [dead] are filled from the current game.</p>
        </div>
      );
  return <BookPages listOnLeft leftLabel="Texts" rightLabel="Text to read" left={left} right={right} />;
}

function TextLink({ text, selected, onOpen }: { text: ReadAloudText; selected: boolean; onOpen(id: string): void }) {
  return (
    <li>
      <button type="button" className={styles.link} aria-current={selected} onClick={() => onOpen(text.id)}>
        {text.favorite ? '★ ' : ''}{text.title}{text.hidden ? ' (hidden)' : ''}
      </button>
    </li>
  );
}

/** Values for the blanks, from the current game where it can tell. */
function useGameBlanks(): BlankValues {
  const { state } = useGame();
  if (!state) return {};
  const phaseNumber = state.phase.number;
  const recentDeaths = state.deaths.filter((death) => death.phase.number === phaseNumber || death.phase.number === phaseNumber - 1);
  const deadNames = recentDeaths.map((death) => state.players.find((player) => player.seat === death.seat)?.name ?? '').filter(Boolean);
  const living = state.players.filter(isLiving);
  const values: BlankValues = {};
  if (deadNames.length === 1) values.dead = deadNames[0];
  if (deadNames.length > 0) values['dead list'] = joinNames(deadNames);
  if (living.length) values.alive = living[0]?.name;
  if (state.ended?.winner) values.winner = state.ended.winner === 'good' ? 'Good' : 'Evil';
  return values;
}

function TextView({ text, categories, editing }: { text: ReadAloudText; categories: string[]; editing: boolean }) {
  const announce = useAnnounce();
  const gameBlanks = useGameBlanks();
  const [asked, setAsked] = useState<BlankValues>({});
  const [title, setTitle] = useState(text.title);
  const [category, setCategory] = useState(text.category);
  const [body, setBody] = useState(text.text);
  const values = { ...gameBlanks, ...Object.fromEntries(Object.entries(asked).filter(([, value]) => value)) };
  const missing = blanksIn(text.text).filter((name) => !values[name as keyof BlankValues]);
  const paragraphs = fillBlanks(text.text, values).split(/\n{2,}/);
  const setRoute = (edit: boolean) => { window.location.hash = edit ? routeHash('read', text.id, 'edit') : routeHash('read', text.id); };

  if (editing) {
    return (
      <div className={styles.detail}>
        <Field label="Title"><input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
        <Field label="Category">
          <input value={category} list="read-categories" onChange={(event) => setCategory(event.target.value)} />
        </Field>
        <datalist id="read-categories">{categories.map((value) => <option key={value} value={value} />)}</datalist>
        <Field label="Text" hint="Blanks: [dead], [alive], [dead list], [revived], [partner], [winner]. A blank line starts a new paragraph.">
          <textarea rows={14} value={body} onChange={(event) => setBody(event.target.value)} />
        </Field>
        <div className={styles.row}>
          <Button tone="primary" onClick={() => void repositories.readAloud.update(text.id, { title, category, text: body }).then(() => setRoute(false))}>Save</Button>
          <Button onClick={() => setRoute(false)}>Cancel</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.detail}>
      <div className={styles.toolbar}>
        <Button size="small" tone={text.queuedFor === 'tonight' ? 'primary' : 'normal'} onClick={() => void repositories.readAloud.update(text.id, { queuedFor: text.queuedFor === 'tonight' ? null : 'tonight' })}>{text.queuedFor === 'tonight' ? 'In tonight\'s queue' : 'Queue for tonight'}</Button>
        <Button size="small" tone="quiet" onClick={() => void repositories.readAloud.update(text.id, { lastUsedAt: nowIso(), queuedFor: null }).then(() => announce('Marked as read.'))}>Mark as read</Button>
        <Button size="small" tone="quiet" aria-pressed={text.favorite} onClick={() => void repositories.readAloud.update(text.id, { favorite: !text.favorite })}>{text.favorite ? '★ Favorite' : '☆ Favorite'}</Button>
        <Button size="small" tone="quiet" onClick={() => setRoute(true)}>Edit</Button>
        <Button size="small" tone="quiet" onClick={() => void repositories.readAloud.update(text.id, { hidden: !text.hidden })}>{text.hidden ? 'Show again' : 'Hide'}</Button>
      </div>
      <h2 className={styles.heading}>{text.title}</h2>
      <p className={styles.small}>{text.category}{text.lastUsedAt ? ` · last read ${timeAgo(text.lastUsedAt)}` : ''}{text.source === 'bundled' ? ' · included with the site' : ''}</p>
      <ReviewNote reasons={text.needsReview} />
      {missing.length > 0 && (
        <div className={styles.blanks}>
          {missing.map((name) => (
            <label key={name}>[{name}] <input value={asked[name as keyof BlankValues] ?? ''} onChange={(event) => setAsked({ ...asked, [name]: event.target.value })} /></label>
          ))}
        </div>
      )}
      <div className={styles.reading}>
        {paragraphs.map((paragraph, index) => <ReadingParagraph key={index} text={paragraph} />)}
      </div>
    </div>
  );
}

/** One paragraph in large type. Lines starting with "# " are headings and "- " lines are bullets, as in the owner's notes. */
function ReadingParagraph({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, index) => {
        const trimmed = line.trim();
        const note = trimmed.includes(looseRuleSentence) ? <span className={styles.looseNote}> ({looseRuleNote})</span> : null;
        if (trimmed.startsWith('# ')) return <h3 key={index}>{trimmed.slice(2)}</h3>;
        if (trimmed.startsWith('- ')) {
          const depth = Math.floor((line.length - line.trimStart().length) / 4);
          return <p key={index} className={styles.bullet} style={{ marginLeft: `${depth * 1.2 + 0.4}em` }}>• {trimmed.slice(2)}{note}</p>;
        }
        return trimmed ? <p key={index}>{trimmed}{note}</p> : null;
      })}
    </>
  );
}

function DeathStories({ kind, stories }: { kind: DeathStory['when']; stories: DeathStory[] }) {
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
      </div>
    </li>
  );
}
