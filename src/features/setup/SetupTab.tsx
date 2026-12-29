// Setup: game nights and new games. Sections on one page, done in any order (spec section 7).
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import { canRemoveGame, gamesOfNight, newGame, removeGame, startGameNight } from '../../data/gameNights';
import type { Game } from '../../data/schemas/game';
import { useAnnounce } from '../../app/announce';
import { setCurrentGame } from '../../data/gameSession';
import { useSettings, writeSetting } from '../../data/settingsStore';
import { useLive } from '../../data/useLive';
import { editionLabels } from '../../official/editions';
import { seatViews } from '../../rules/status/seatTags';
import { formatDate } from '../../utils/time';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { PlayerCircle } from '../../ui/components/PlayerCircle';
import { useGame } from '../game/GameContext';
import { NightSection } from './NightSection';
import { GameSetupSections } from './GameSetupSections';
import styles from './SetupTab.module.css';

export default function SetupTab(_props: { detail: string[] }) {
  const settings = useSettings();
  const game = useGame();
  const night = useLive(async () => (settings.currentNightId ? repositories.gameNights.get(settings.currentNightId) : undefined), [settings.currentNightId]);
  const games = useLive(async () => (settings.currentNightId ? gamesOfNight(settings.currentNightId) : []), [settings.currentNightId]) ?? [];
  const [drawSeat, setDrawSeat] = useState<number | null>(null);
  const announce = useAnnounce();

  const seats = useMemo(() => (game.state ? seatViews(game.state) : []), [game.state]);
  const bundle = game.bundle && game.bundle.game.nightId === night?.id ? game.bundle : undefined;
  const scriptName = bundle?.script?.name ?? (bundle ? editionLabels[bundle.game.scriptId] ?? '' : '');

  const remove = async (removed: Game) => {
    await removeGame(removed);
    announce(`Removed game ${removed.number}.`);
  };

  const left = (
    <>
      {seats.length ? (
        <PlayerCircle
          seats={seats}
          selectedSeats={drawSeat === null ? [] : [drawSeat]}
          onSelect={(seat) => setDrawSeat((current) => (current === seat ? null : seat))}
          selectLabel="Choose this seat for who drew what"
          center={
            <>
              <h1 className={styles.centerTitle}>Setup</h1>
              <p className={styles.centerSub}>{seats.filter((seat) => !seat.isTraveller).length} players</p>
            </>
          }
        />
      ) : (
        <div className={styles.emptyCircle}>
          <h1 className={styles.centerTitle}>Setup</h1>
          <p className={styles.centerSub}>{bundle ? 'Add players in step 3 and their seats appear here.' : 'Start a game night, then a game.'}</p>
        </div>
      )}
      <p className={styles.footer}>{bundle ? `${scriptName}, game ${bundle.game.number}` : ' '}</p>
    </>
  );

  const right = !night ? (
    <div className={styles.start}>
      <h2 className={styles.heading}>Tonight</h2>
      <p>Start a game night to get the checklist, announcements and your first game.</p>
      <Button tone="primary" size="large" onClick={() => void startGameNight()}>Start tonight's game night</Button>
    </div>
  ) : (
    <div className={styles.work}>
      <div className={styles.nightBar}>
        <h2 className={styles.heading}>Game night, {formatDate(night.date)}</h2>
        <Button size="small" tone="quiet" onClick={() => void (async () => {
          await writeSetting('currentNightId', null);
          await setCurrentGame(null);
        })()}>Finish this night</Button>
      </div>
      <NightSection night={night} />
      <div className={styles.games} role="tablist" aria-label="Games tonight">
        {games.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={entry.id === game.gameId}
            className={[styles.gameTab, entry.id === game.gameId ? styles.gameTabCurrent : ''].join(' ')}
            onClick={() => void setCurrentGame(entry.id)}
          >
            Game {entry.number}{entry.status === 'finished' ? ' ✓' : entry.status === 'playing' ? ' (playing)' : ''}
          </button>
        ))}
        <Button size="small" onClick={() => void newGame(night.id, bundle?.game.scriptId ?? 'tb', bundle?.game.playerCount ?? 8)}>+ New game</Button>
        {bundle && canRemoveGame(bundle.game) && bundle.events.length === 0 && (
          <Button size="small" tone="quiet" onClick={() => void remove(bundle.game)}>Remove game {bundle.game.number}</Button>
        )}
      </div>
      {bundle ? (
        <GameSetupSections key={bundle.game.id} bundle={bundle} gamesTonight={games} drawSeat={drawSeat} setDrawSeat={setDrawSeat} />
      ) : (
        <p className={styles.hint}>{games.length ? 'Choose a game above, or add a new one.' : 'No games yet tonight. Add one with + New game.'}</p>
      )}
    </div>
  );

  return <BookPages leftLabel="Player circle" rightLabel="Setup" left={left} right={right} />;
}
