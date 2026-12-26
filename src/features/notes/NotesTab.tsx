// Notes: every note in time order, or one player's story. Search, edit, and undoable delete (spec section 10).
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import { noteTypes, type Note, type NoteType } from '../../data/schemas/notes';
import { useLive } from '../../data/useLive';
import { roleName } from '../../official/roles';
import { buildNightSteps } from '../../rules/night/buildSteps';
import { activeEffects } from '../../rules/status/effects';
import { searchable } from '../../utils/text';
import { formatDate, timeAgo } from '../../utils/time';
import { useAnnounce } from '../../app/announce';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { useGame } from '../game/GameContext';
import { GameLeftPage } from '../game/GameLeftPage';
import { JotBox } from './JotBox';
import styles from './notes.module.css';
import { none } from '../../utils/empty';

const typeLabels: Record<NoteType, string> = { moment: 'Moment', claim: 'Claim', gossip: 'Gossip', ruling: 'Ruling', reminder: 'Reminder', other: 'Other' };

export default function NotesTab(_props: { detail: string[] }) {
  const game = useGame();
  const announce = useAnnounce();
  const [seat, setSeat] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<NoteType | ''>('');
  const [scope, setScope] = useState<'game' | 'all'>(game.gameId ? 'game' : 'all');
  const notes = useLive(() => repositories.notes.list(), []) ?? none;
  const nights = useLive(() => repositories.gameNights.list(), []) ?? [];

  const search = searchable(query);
  const shown = useMemo(() => notes
    .filter((note) => scope === 'all' || note.gameId === game.gameId)
    .filter((note) => !typeFilter || note.type === typeFilter)
    .filter((note) => seat === null || note.playerSeats.includes(seat))
    .filter((note) => !search || searchable(`${note.text} ${note.playerNames.join(' ')}`).includes(search))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt)), [notes, scope, game.gameId, typeFilter, seat, search]);

  const remove = async (note: Note) => {
    await repositories.notes.remove(note.id);
    announce('Note deleted. Press Undo to bring it back.');
    setLastDeleted(note.id);
  };
  const [lastDeleted, setLastDeleted] = useState<string | null>(null);

  const left = game.state ? (
    <GameLeftPage onSelect={(picked) => setSeat((current) => (current === picked ? null : picked))} selectedSeats={seat === null ? [] : [seat]} selectLabel="Show this player's notes" />
  ) : (
    <div className={styles.filters}>
      <h1 className={styles.title}>Notes</h1>
      <p className={styles.small}>No game is running, so all notes are shown.</p>
    </div>
  );

  const right = (
    <div className={styles.right}>
      <div className={styles.toolbar}>
        <input type="search" placeholder="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search notes" />
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as NoteType | '')} aria-label="Type">
          <option value="">All types</option>
          {noteTypes.map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
        </select>
        <select value={scope} onChange={(event) => setScope(event.target.value as 'game' | 'all')} aria-label="Which notes">
          {game.gameId && <option value="game">This game</option>}
          <option value="all">All games</option>
        </select>
        {lastDeleted && <Button size="small" onClick={() => void repositories.notes.restore(lastDeleted).then(() => { setLastDeleted(null); announce('Note restored.'); })}>Undo delete</Button>}
      </div>
      {seat !== null && game.state && <PlayerStory seat={seat} onClear={() => setSeat(null)} />}
      <ul className={styles.list} aria-label="Notes">
        {shown.map((note) => <NoteRow key={note.id} note={note} nightDate={nights.find((night) => night.id === note.nightId)?.date} onDelete={() => void remove(note)} />)}
        {!shown.length && <li className={styles.small}>No notes {query ? 'match' : 'yet'}.</li>}
      </ul>
      {game.gameId && <div className={styles.jot}><JotBox compact /></div>}
    </div>
  );

  return <BookPages leftLabel="Player circle" rightLabel="Notes" left={left} right={right} />;
}

function NoteRow({ note, nightDate, onDelete }: { note: Note; nightDate?: string; onDelete(): void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  return (
    <li className={styles.note}>
      <div className={styles.meta}>
        <span className={styles.type}>{typeLabels[note.type]}</span>
        {note.phaseLabel && <span>{note.phaseLabel}</span>}
        {nightDate && <span>{formatDate(nightDate)}</span>}
        <span>{timeAgo(note.createdAt)}</span>
        {note.playerNames.length > 0 && <span>{note.playerNames.join(', ')}</span>}
        {note.reminderTrigger && <span>Reminder: {note.reminderTrigger.replace('-', ' ')}{note.reminderDone ? ' (done)' : ''}</span>}
        {note.type === 'gossip' && note.gossipTruth && note.gossipTruth !== 'unknown' && <span>{note.gossipTruth === 'true' ? 'True' : 'False'}</span>}
      </div>
      {editing ? (
        <div className={styles.edit}>
          <textarea value={text} rows={3} onChange={(event) => setText(event.target.value)} aria-label="Note text" />
          <div className={styles.actions}>
            <Button size="small" tone="primary" onClick={() => void repositories.notes.update(note.id, { text }).then(() => setEditing(false))}>Save</Button>
            <Button size="small" onClick={() => { setText(note.text); setEditing(false); }}>Cancel</Button>
          </div>
        </div>
      ) : <p className={styles.text}>{note.text}</p>}
      {!editing && (
        <div className={styles.actions}>
          <Button size="small" tone="quiet" onClick={() => setEditing(true)}>Edit</Button>
          <Button size="small" tone="quiet" aria-pressed={note.favorite} onClick={() => void repositories.notes.update(note.id, { favorite: !note.favorite })}>{note.favorite ? '★ Favorite' : '☆ Favorite'}</Button>
          {note.reminderTrigger && !note.reminderDone && <Button size="small" tone="quiet" onClick={() => void repositories.notes.update(note.id, { reminderDone: true })}>Mark reminder done</Button>}
          <Button size="small" tone="quiet" onClick={onDelete}>Delete</Button>
        </div>
      )}
    </li>
  );
}

/** One player's story: character, claims, status, night choices and information received. */
function PlayerStory({ seat, onClear }: { seat: number; onClear(): void }) {
  const { state } = useGame();
  if (!state) return null;
  const player = state.players.find((candidate) => candidate.seat === seat);
  if (!player) return null;
  const effects = activeEffects(state).filter((effect) => effect.target === seat);
  const nights = Array.from({ length: Math.max(1, state.phase.kind === 'night' ? state.phase.number : state.phase.number) }, (_, index) => index + 1);
  const actions = nights.flatMap((night) => buildNightSteps(state, night)
    .filter((step) => step.seat === seat && state.steps[step.key])
    .map((step) => ({ night, step, record: state.steps[step.key] })));
  const chosenBy = nights.flatMap((night) => buildNightSteps(state, night)
    .filter((step) => step.seat !== seat && state.steps[step.key]?.choice.players?.includes(seat))
    .map((step) => `Night ${night}: chosen by the ${step.title}${step.playerName ? ` (${step.playerName})` : ''}`));
  return (
    <section className={styles.story} aria-label={`${player.name}'s story`}>
      <div className={styles.storyHeader}>
        {player.characterId && <CharacterIcon characterId={player.characterId} size={48} alignment={player.alignment} />}
        <div>
          <h2 className={styles.storyName}>{player.name}</h2>
          <p>{player.characterId ? roleName(player.characterId) : 'Unknown'}{player.believedId && player.believedId !== player.characterId ? ` (thinks ${roleName(player.believedId)})` : ''} · {player.alignment} · {player.alive ? 'alive' : 'dead'}</p>
        </div>
        <Button size="small" tone="quiet" onClick={onClear}>Show all notes</Button>
      </div>
      {effects.length > 0 && <p><strong>Now:</strong> {effects.map((effect) => effect.label).join(', ')}</p>}
      {state.deaths.filter((death) => death.seat === seat).map((death) => <p key={`${death.phase.kind}${death.phase.number}`}>Died {death.phase.kind} {death.phase.number} ({death.cause}).</p>)}
      {actions.length > 0 && (
        <>
          <h3>Night choices and information</h3>
          <ul className={styles.compact}>
            {actions.map(({ night, step, record }) => (
              <li key={step.key}>Night {night}, {step.title}: {record?.result || 'done'}{record?.trueAnswer ? `. True answer: ${record.trueAnswer}` : ''}{record?.shown ? `. Shown: ${record.shown}` : ''}</li>
            ))}
          </ul>
        </>
      )}
      {chosenBy.length > 0 && <><h3>Chosen by others</h3><ul className={styles.compact}>{chosenBy.map((line) => <li key={line}>{line}</li>)}</ul></>}
    </section>
  );
}
