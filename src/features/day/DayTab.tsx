// Day: timer, nominations, day abilities, gossip, penalties and nightfall (spec section 9).
import { useMemo, useState } from 'react';
import { pendingPrompts } from '../../rules/reactions/prompts';
import { isLiving } from '../../rules/status/players';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { usePageShortcuts } from '../../app/pageShortcuts';
import { BookPages } from '../../ui/components/Book';
import { Button } from '../../ui/components/Button';
import { useGame } from '../game/GameContext';
import { GameLeftPage } from '../game/GameLeftPage';
import { NoGame } from '../game/NoGame';
import { PromptCards } from '../game/PromptCards';
import { DueReminders } from '../game/DueReminders';
import { EndGameButton } from '../game/EndGame';
import { PlayerPanel } from '../game/PlayerPanel';
import { JotBox } from '../notes/JotBox';
import { useSound } from '../sound/SoundContext';
import { DayAbilities } from './DayAbilities';
import { EndOfDay } from './EndOfDay';
import { GossipLog } from './GossipLog';
import { NominationPanel, type NominationDraft } from './NominationPanel';
import { Penalties } from './Penalties';
import { TimerCard } from './TimerCard';
import { useTimer } from './TimerContext';
import styles from './day.module.css';

export default function DayTab(_props: { detail: string[] }) {
  const game = useGame();
  const timer = useTimer();
  const sound = useSound();
  const announce = useAnnounce();
  const [nomination, setNomination] = useState<NominationDraft | null>(null);
  const [gossipSeat, setGossipSeat] = useState<number | null>(null);
  const [panelSeat, setPanelSeat] = useState<number | null>(null);
  const [mode, setMode] = useState<'panel' | 'gossip'>('panel');
  const state = game.state;
  const prompts = useMemo(() => (state ? pendingPrompts(state) : []), [state]);

  usePageShortcuts({ onSpace: timer.toggle });

  if (!state || !game.bundle) {
    return <NoGame title="Day"><p>No game is running.</p><Button tone="primary" onClick={() => { window.location.hash = routeHash('setup'); }}>Go to Setup</Button></NoGame>;
  }
  if (state.phase.kind !== 'day') {
    return <NoGame title="Day" showCircle={state.phase.kind === 'night'}><p>{state.phase.kind === 'night' ? `It is night ${state.phase.number}.` : 'The game has not started.'}</p><Button tone="primary" onClick={() => { window.location.hash = routeHash(state.phase.kind === 'night' ? 'night' : 'setup'); }}>{state.phase.kind === 'night' ? 'Go to Night' : 'Go to Setup'}</Button></NoGame>;
  }
  const day = state.phase.number;
  const bundle = game.bundle;

  const selectSeat = (seat: number) => {
    if (nomination) {
      if (nomination.stage === 'nominator') setNomination({ ...nomination, nominator: seat, stage: 'nominee' });
      else if (nomination.stage === 'nominee') setNomination({ ...nomination, nominee: seat, stage: 'votes' });
      else {
        const player = state.players.find((candidate) => candidate.seat === seat);
        if (player && !isLiving(player) && player.ghostVoteUsed && !nomination.isExile && !nomination.voters.includes(seat)) {
          announce(`${player.name} has used their ghost vote.`);
          return;
        }
        setNomination({ ...nomination, typedTotal: '', voters: nomination.voters.includes(seat) ? nomination.voters.filter((other) => other !== seat) : [...nomination.voters, seat] });
      }
      return;
    }
    if (mode === 'gossip') setGossipSeat(seat);
    else setPanelSeat(seat);
  };

  const selectLabel = nomination
    ? nomination.stage === 'nominator' ? 'Choose the nominator' : nomination.stage === 'nominee' ? 'Choose the nominee' : 'Toggle a vote'
    : mode === 'gossip' ? 'Choose who made the statement' : 'Open the player panel';

  const right = (
    <div className={styles.right}>
      <div className={styles.toolbar}>
        <div role="radiogroup" aria-label="Selecting a seat" className={styles.modeSwitch}>
          <button type="button" role="radio" aria-checked={mode === 'panel'} onClick={() => setMode('panel')}>Seat opens player</button>
          <button type="button" role="radio" aria-checked={mode === 'gossip'} onClick={() => setMode('gossip')}>Seat starts gossip</button>
        </div>
        <Button size="small" tone="quiet" onClick={() => void game.undo().then((count) => announce(count ? 'Undone.' : 'Nothing to undo.'))}>Undo</Button>
        <EndGameButton state={state} game={bundle.game} dispatch={game.dispatch} />
      </div>
      <TimerCard onNominations={() => setNomination((current) => current ?? { stage: 'nominator', nominator: null, nominee: null, voters: [], typedTotal: '', isExile: false })} />
      <PromptCards prompts={prompts} dispatch={game.dispatch} />
      <DueReminders place="day" />
      <NominationPanel state={state} day={day} draft={nomination} setDraft={setNomination} dispatch={game.dispatch} />
      <DayAbilities state={state} day={day} dispatch={game.dispatch} />
      <GossipLog gameId={bundle.game.id} nightId={bundle.game.nightId} state={state} day={day} seat={gossipSeat} clearSeat={() => setGossipSeat(null)} />
      <Penalties state={state} day={day} gameId={bundle.game.id} nightId={bundle.game.nightId} dispatch={game.dispatch} />
      <EndOfDay state={state} day={day} dispatch={game.dispatch} onNight={() => {
        timer.reset('day');
        void sound.startLoop('night');
        window.location.hash = routeHash('night');
      }} />
      <div className={styles.jot}><JotBox compact /></div>
    </div>
  );

  return (
    <>
      <BookPages
        leftLabel="Player circle"
        rightLabel="Today"
        left={<GameLeftPage onSelect={selectSeat} selectLabel={selectLabel} activeSeats={nomination ? [nomination.nominator, nomination.nominee].filter((seat): seat is number => seat !== null) : []} selectedSeats={nomination ? nomination.voters : gossipSeat !== null ? [gossipSeat] : []} />}
        right={right}
      />
      <PlayerPanel seat={panelSeat} onClose={() => setPanelSeat(null)} />
    </>
  );
}
