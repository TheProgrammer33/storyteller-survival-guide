// Past games: game nights by date, a full replay of each game, player, character and script stats, and moments
// (spec section 14). History starts with the first game recorded in the site; past games are not imported.
import { useMemo, useState } from 'react';
import { appendEvents } from '../../data/gameSession';
import { loadHistory, type HistoryGame } from '../../data/history';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import { roleName } from '../../official/roles';
import { describeEvent } from '../../rules/describeEvent';
import { engineEvents, setupFromBundle } from '../../data/gameSession';
import { phaseTitle } from '../../rules/phase';
import { buildTimeline } from '../../rules/state/buildState';
import { seatViews } from '../../rules/status/seatTags';
import { characterStats, overusedCharacters, playerStats, rate, scriptStats } from '../../rules/stats';
import { routeHash } from '../../app/useHashRoute';
import { searchable } from '../../utils/text';
import { formatDate } from '../../utils/time';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { PlayerCircle } from '../../ui/components/PlayerCircle';
import { EndGameButton } from '../game/EndGame';
import styles from './past.module.css';

const views = [
  { id: '', label: 'Game nights' },
  { id: 'players', label: 'Players' },
  { id: 'characters', label: 'Characters' },
  { id: 'scripts', label: 'Scripts' },
  { id: 'moments', label: 'Moments' },
] as const;

export default function PastGamesTab({ detail }: { detail: string[] }) {
  const history = useLive(() => loadHistory(), []);
  const nights = useLive(() => repositories.gameNights.list(), []) ?? [];
  const [view, gameId] = detail;

  if (view === 'game' && gameId) {
    const entry = history?.find((candidate) => candidate.gameId === gameId);
    if (!history) return <BookPages leftLabel="Replay" rightLabel="Events" left={<p>Loading…</p>} right={null} />;
    if (!entry) return <BookPages leftLabel="Replay" rightLabel="Events" left={<p>That game was not found.</p>} right={<Button onClick={() => { window.location.hash = routeHash('past'); }}>Back to past games</Button>} />;
    return <Replay key={entry.gameId} entry={entry} />;
  }

  const entries = history ?? [];
  const left = (
    <div className={styles.left}>
      <h1 className={styles.title}>Past games</h1>
      <nav aria-label="Past games views" className={styles.views}>
        {views.map((item) => (
          <a key={item.id} href={item.id ? routeHash('past', item.id) : routeHash('past')} aria-current={(view ?? '') === item.id ? 'page' : undefined}>{item.label}</a>
        ))}
      </nav>
      {entries.length === 0 && history && (
        <p className={styles.empty}>No games yet. History starts with the first game you record here: past games are not imported. Player stats begin then too.</p>
      )}
      {entries.length > 0 && <p className={styles.small}>{entries.length} recorded {entries.length === 1 ? 'game' : 'games'}. Every percentage shows how many games it comes from, and none is shown for fewer than 3.</p>}
    </div>
  );

  let right;
  switch (view) {
    case 'players': right = <Players entries={entries} />; break;
    case 'characters': right = <Characters entries={entries} />; break;
    case 'scripts': right = <Scripts entries={entries} />; break;
    case 'moments': right = <Moments />; break;
    default: right = (
      <div className={styles.detail}>
        <h2 className={styles.heading}>Game nights</h2>
        {[...nights].sort((first, second) => second.date.localeCompare(first.date)).map((night) => {
          const games = entries.filter((entry) => entry.bundle.game.nightId === night.id).sort((first, second) => first.bundle.game.number - second.bundle.game.number);
          return (
            <section key={night.id} className={styles.night}>
              <h3>{formatDate(night.date)}</h3>
              {night.announcements && <p className={styles.small}>{night.announcements}</p>}
              {!games.length && <p className={styles.small}>No games played.</p>}
              <ul className={styles.games}>
                {games.map((entry) => (
                  <li key={entry.gameId}>
                    <a href={routeHash('past', 'game', entry.gameId)}>Game {entry.bundle.game.number}: {entry.scriptName}</a>
                    <span className={styles.small}> · {entry.final.players.length} players · {entry.winner ? `${entry.winner} won` : entry.bundle.game.status === 'playing' ? 'in progress' : 'no result'}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    );
  }
  return <BookPages listOnLeft leftLabel="Past games" rightLabel="Details" left={left} right={right} />;
}

function Replay({ entry }: { entry: HistoryGame }) {
  const events = useMemo(() => engineEvents(entry.bundle.events), [entry]);
  const timeline = useMemo(() => buildTimeline(setupFromBundle(entry.bundle), events), [entry, events]);
  const lines = useMemo(() => events.map((event, index) => ({ index: index + 1, text: describeEvent(event, timeline[index] ?? timeline[0]!) })).filter((line) => line.text), [events, timeline]);
  const [position, setPosition] = useState(timeline.length - 1);
  const state = timeline[position] ?? entry.final;
  const notes = useLive(() => repositories.notes.where('gameId', entry.gameId), [entry.gameId]) ?? [];
  const game = entry.bundle.game;
  const left = (
    <div className={styles.replayLeft}>
      <PlayerCircle seats={seatViews(state)} center={<><h1 className={styles.phase}>{phaseTitle(state.phase)}</h1><p className={styles.small}>{entry.scriptName}, game {game.number}</p></>} />
      <div className={styles.scrubber}>
        <Button size="small" onClick={() => setPosition(Math.max(0, position - 1))} disabled={position === 0}>Back</Button>
        <input type="range" min={0} max={timeline.length - 1} value={position} onChange={(event) => setPosition(Number(event.target.value))} aria-label="Replay position" />
        <Button size="small" onClick={() => setPosition(Math.min(timeline.length - 1, position + 1))} disabled={position >= timeline.length - 1}>Forward</Button>
      </div>
    </div>
  );
  const right = (
    <div className={styles.detail}>
      <div className={styles.row}>
        <a href={routeHash('past')}>← Past games</a>
        <EndGameButton state={entry.final} game={game} dispatch={(newEvents) => appendEvents(game.id, newEvents)} />
      </div>
      <h2 className={styles.heading}>Game {game.number}: {entry.scriptName}</h2>
      <p>{entry.winner ? `${entry.winner === 'good' ? 'Good' : 'Evil'} won.` : 'No winner recorded.'} {game.result?.howEnded}</p>
      {game.result?.wentWell && <p><strong>Went well:</strong> {game.result.wentWell}</p>}
      {game.result?.toChange && <p><strong>To change:</strong> {game.result.toChange}</p>}
      <h3>What happened</h3>
      <ol className={styles.events}>
        {lines.map((line) => (
          <li key={line.index}>
            <button type="button" className={styles.eventButton} aria-current={line.index === position} onClick={() => setPosition(line.index)}>{line.text}</button>
          </li>
        ))}
      </ol>
      {notes.length > 0 && (
        <>
          <h3>Notes</h3>
          <ul className={styles.events}>{notes.map((note) => <li key={note.id}><span className={styles.small}>{note.phaseLabel}</span> {note.text}</li>)}</ul>
        </>
      )}
    </div>
  );
  return <BookPages leftLabel="Replay circle" rightLabel="Events" left={left} right={right} />;
}

function Players({ entries }: { entries: HistoryGame[] }) {
  const stats = playerStats(entries);
  if (!stats.length) return <div className={styles.detail}><h2 className={styles.heading}>Players</h2><p className={styles.small}>No games recorded yet. Player stats begin with the first game recorded here.</p></div>;
  return (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Players</h2>
      <table className={styles.table}>
        <thead><tr><th>Player</th><th>Games</th><th>Good / evil</th><th>Wins</th><th>Survived</th><th>Nominations</th><th>Most played</th></tr></thead>
        <tbody>
          {stats.map((player) => {
            const top = Object.entries(player.characters).sort((first, second) => second[1] - first[1]).slice(0, 2);
            return (
              <tr key={player.name}>
                <td>{player.name}</td>
                <td>{player.games}</td>
                <td>{player.good} / {player.evil}</td>
                <td>{rate(player.wins, player.games) ?? `${player.wins} (too few games for a rate)`}{player.wins ? <span className={styles.small}> · good {player.goodWins}, evil {player.evilWins}</span> : null}</td>
                <td>{player.survived}</td>
                <td>{player.nominations}</td>
                <td>{top.map(([id, count]) => `${roleName(id)} ×${count}`).join(', ')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Characters({ entries }: { entries: HistoryGame[] }) {
  const stats = characterStats(entries);
  const overused = overusedCharacters(entries);
  return (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Characters</h2>
      {overused.length > 0 && <p><strong>Used a lot lately:</strong> {overused.map((item) => `${roleName(item.characterId)} (${item.count} of the last 6 games)`).join(', ')}</p>}
      {!stats.length && <p className={styles.small}>No games recorded yet.</p>}
      {stats.length > 0 && (
        <table className={styles.table}>
          <thead><tr><th>Character</th><th>Times used</th><th>Last used</th><th>Their team won</th></tr></thead>
          <tbody>
            {stats.map((item) => (
              <tr key={item.characterId}>
                <td><a href={routeHash('characters', item.characterId)}>{roleName(item.characterId)}</a></td>
                <td>{item.used}</td>
                <td>{item.lastUsed ? formatDate(item.lastUsed.slice(0, 10)) : ''}</td>
                <td>{rate(item.wins, item.decided) ?? `${item.wins} of ${item.decided}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className={styles.small}>For characters never used, open the Characters tab: each one shows how often it has been used.</p>
    </div>
  );
}

function Scripts({ entries }: { entries: HistoryGame[] }) {
  const stats = scriptStats(entries);
  return (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Scripts</h2>
      {!stats.length && <p className={styles.small}>No games recorded yet.</p>}
      {stats.length > 0 && (
        <table className={styles.table}>
          <thead><tr><th>Script</th><th>Games</th><th>Good wins</th><th>Evil wins</th><th>Average days</th></tr></thead>
          <tbody>
            {stats.map((item) => (
              <tr key={item.scriptId}>
                <td>{item.scriptName}</td>
                <td>{item.games}</td>
                <td>{rate(item.goodWins, item.games) ?? item.goodWins}</td>
                <td>{rate(item.evilWins, item.games) ?? item.evilWins}</td>
                <td>{item.averageDays}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Moments() {
  const notes = useLive(async () => (await repositories.notes.list()).filter((note) => note.type === 'moment'), []) ?? [];
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [random, setRandom] = useState<string | null>(null);
  const search = searchable(query);
  const shown = notes.filter((note) => (!onlyFavorites || note.favorite) && (!search || searchable(`${note.text} ${note.playerNames.join(' ')}`).includes(search)));
  const randomNote = notes.find((note) => note.id === random);
  return (
    <div className={styles.detail}>
      <h2 className={styles.heading}>Moments</h2>
      <div className={styles.row}>
        <input type="search" placeholder="Search moments" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search moments" />
        <label><input type="checkbox" checked={onlyFavorites} onChange={(event) => setOnlyFavorites(event.target.checked)} /> Favorites only</label>
        <Button size="small" disabled={!notes.length} onClick={() => setRandom(notes[Math.floor(Math.random() * notes.length)]?.id ?? null)}>Random moment</Button>
      </div>
      {randomNote && <blockquote className={styles.random}>{randomNote.text}{randomNote.playerNames.length ? ` (${randomNote.playerNames.join(', ')})` : ''}</blockquote>}
      {!notes.length && <p className={styles.small}>No moments yet. Jot one down during a game; "Moment" is the default type.</p>}
      <ul className={styles.moments}>
        {shown.map((note) => (
          <li key={note.id}>
            <p>{note.text}</p>
            <p className={styles.small}>{note.phaseLabel}{note.playerNames.length ? ` · ${note.playerNames.join(', ')}` : ''}
              {' '}<button type="button" className={styles.linkButton} onClick={() => void repositories.notes.update(note.id, { favorite: !note.favorite })}>{note.favorite ? '★ Favorite' : '☆ Favorite'}</button>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
