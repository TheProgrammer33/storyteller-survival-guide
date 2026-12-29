// Night: the player circle on the left, tonight's list on the right (spec section 8).
import { useEffect, useMemo, useRef, useState } from 'react';
import { writeSetting, useSettings } from '../../data/settingsStore';
import type { ShowCard } from '../../rules/characters/types';
import { buildNightSteps } from '../../rules/night/buildSteps';
import { completeStep, skipStep } from '../../rules/night/completeStep';
import { guideStep } from '../../rules/night/guide';
import type { NightStep } from '../../rules/night/nightStep';
import { pendingPrompts } from '../../rules/reactions/prompts';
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
import { JotBox } from '../notes/JotBox';
import { useSound } from '../sound/SoundContext';
import { TurnOnSound } from '../sound/TurnOnSound';
import { DawnPanel } from './DawnPanel';
import { ShowCardOverlay } from './ShowCardOverlay';
import { StepCard } from './StepCard';
import { StepRow } from './StepRow';
import { useStepDrafts } from './useStepDrafts';
import styles from './night.module.css';

export default function NightTab(_props: { detail: string[] }) {
  const game = useGame();
  const settings = useSettings();
  const sound = useSound();
  const announce = useAnnounce();
  const state = game.state;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const stepDrafts = useStepDrafts(game.gameId);
  const drafts = stepDrafts.choices;
  const falseTicks = stepDrafts.falseInfo;
  const [showing, setShowing] = useState<ShowCard[] | null>(null);

  const steps = useMemo(() => (state && state.phase.kind === 'night' ? buildNightSteps(state) : []), [state]);
  const firstOpen = steps.find((step) => !state?.steps[step.key] && !step.greyedReason) ?? steps.find((step) => !state?.steps[step.key]);
  const current = steps.find((step) => step.key === openKey) ?? firstOpen ?? null;

  // When a step is finished, move on to the next open one.
  useEffect(() => {
    if (openKey && state?.steps[openKey]) setOpenKey(null);
  }, [openKey, state]);

  // Keep the current step in view, even with 15 players (spec section 3, Screen sizes).
  const currentKey = current?.key;
  useEffect(() => {
    if (!currentKey) return;
    document.getElementById(`step-title-${currentKey}`)?.closest('article')?.scrollIntoView({ block: 'nearest' });
  }, [currentKey]);

  const guide = useMemo(() => (state && current ? guideStep(state, current, drafts[current.key] ?? {}) : null), [state, current, drafts]);
  const prompts = useMemo(() => (state ? pendingPrompts(state) : []), [state]);

  const busy = useRef(false);
  useEffect(() => {
    busy.current = false;
  }, [state?.eventCount]);
  const finish = async (step: NightStep) => {
    if (!state || busy.current || state.steps[step.key]) return;
    if (step.entryId === 'dawn') return;
    busy.current = true;
    try {
      await game.dispatch(completeStep(state, step, drafts[step.key] ?? {}, falseTicks[step.key]));
      setOpenKey(null);
    } finally {
      // Wait for the saved event to come back through the live query before taking another Enter.
      window.setTimeout(() => { busy.current = false; }, 1500);
    }
  };

  const indexOfCurrent = current ? steps.findIndex((step) => step.key === current.key) : -1;
  const goBack = () => {
    const previous = steps[indexOfCurrent - 1];
    if (previous) setOpenKey(previous.key);
  };
  const goNext = () => {
    const next = steps[indexOfCurrent + 1];
    if (next) setOpenKey(next.key);
  };

  usePageShortcuts({
    onEnter: () => {
      if (current && current.entryId !== 'dawn') void finish(current);
    },
    onBack: goBack,
    onSpace: () => void sound.toggleLoop('night'),
  });

  if (!state || !game.bundle) {
    return (
      <NoGame title="Night">
        <p>No game is running.</p>
        <Button tone="primary" onClick={() => { window.location.hash = routeHash('setup'); }}>Go to Setup</Button>
      </NoGame>
    );
  }
  if (state.phase.kind === 'setup') {
    return (
      <NoGame title="Night">
        <p>The game has not started yet.</p>
        <Button tone="primary" onClick={() => void game.dispatch([{ type: 'phase', phase: { kind: 'night', number: 1 } }]).then(() => sound.startLoop('night'))}>Start the first night</Button>
      </NoGame>
    );
  }
  if (state.phase.kind === 'day') {
    return (
      <NoGame title="Night" showCircle>
        <p>It is day {state.phase.number}.</p>
        <Button tone="primary" onClick={() => { window.location.hash = routeHash('day'); }}>Go to Day</Button>
      </NoGame>
    );
  }

  const takesPlayers = guide?.input && (guide.input.kind === 'players' || guide.input.kind === 'players-and-character') ? guide.input : null;
  const draft = current ? drafts[current.key] ?? {} : {};
  const selectSeat = (seat: number) => {
    if (!current || !takesPlayers) return;
    const chosen = draft.players ?? [];
    let next: number[];
    if (chosen.includes(seat)) next = chosen.filter((other) => other !== seat);
    else if (takesPlayers.count === 1) next = [seat];
    else next = [...chosen, seat].slice(-takesPlayers.count);
    stepDrafts.setChoice(current.key, { ...draft, players: next });
  };
  const singleView = settings.nightView === 'single';
  const moveStep = (step: NightStep, direction: -1 | 1) => {
    const index = steps.findIndex((candidate) => candidate.key === step.key);
    const others = steps.filter((candidate) => candidate.key !== step.key);
    const targetIndex = Math.max(0, Math.min(others.length, index + direction));
    const afterKey = targetIndex === 0 ? null : others[targetIndex - 1]?.key ?? null;
    void game.dispatch([{ type: 'step-moved', stepKey: step.key, afterKey }]);
  };

  const card = current && guide ? (
    current.entryId === 'dawn' ? (
      <DawnPanel key={current.key} state={state} night={state.phase.number} dispatch={game.dispatch} onDayStarted={() => { sound.stopLoop('night'); window.location.hash = routeHash('day'); }} />
    ) : (
      <StepCard
        key={current.key}
        state={state}
        step={current}
        guide={guide}
        draft={draft}
        setDraft={(choice) => stepDrafts.setChoice(current.key, choice)}
        falseTick={falseTicks[current.key]}
        setFalseTick={(isFalse) => stepDrafts.setFalseInfo(current.key, isFalse)}
        onDone={() => void finish(current)}
        onSkip={() => void game.dispatch(skipStep(current))}
        onShow={setShowing}
        dispatch={game.dispatch}
        large={singleView}
      />
    )
  ) : null;

  const right = (
    <div className={styles.right}>
      <div className={styles.toolbar}>
        <div role="radiogroup" aria-label="Night view" className={styles.viewSwitch}>
          <button type="button" role="radio" aria-checked={!singleView} onClick={() => void writeSetting('nightView', 'list')}>List</button>
          <button type="button" role="radio" aria-checked={singleView} onClick={() => void writeSetting('nightView', 'single')}>One at a time</button>
        </div>
        <Button size="small" tone="quiet" onClick={() => void game.undo().then((count) => announce(count ? 'Undone.' : 'Nothing to undo.'))} aria-keyshortcuts="Control+Z">Undo</Button>
        <EndGameButton state={state} game={game.bundle.game} dispatch={game.dispatch} />
        <AddStep afterKey={current?.key ?? null} night={state.phase.number} onAdd={(label, afterKey) => void game.dispatch([{ type: 'step-added', stepKey: `n${state.phase.number}:extra:${Date.now()}`, label, afterKey, night: state.phase.number }])} />
      </div>
      <PromptCards prompts={prompts} dispatch={game.dispatch} />
      <DueReminders place={current?.entryId === 'dawn' ? 'dawn' : 'night'} />
      {singleView ? (
        <div className={styles.single}>
          <p className={styles.small}>Step {indexOfCurrent + 1} of {steps.length}</p>
          {card}
          <div className={styles.singleNav}>
            <Button onClick={goBack} disabled={indexOfCurrent <= 0} aria-keyshortcuts="Backspace">Back</Button>
            <Button onClick={goNext} disabled={indexOfCurrent >= steps.length - 1}>Next</Button>
          </div>
        </div>
      ) : (
        <ol className={styles.list} aria-label="Tonight's steps">
          {steps.map((step) => (
            <li key={step.key}>
              {current && step.key === current.key ? card : (
                <StepRow step={step} record={state.steps[step.key]} onOpen={() => setOpenKey(step.key)} onReopen={() => void game.dispatch([{ type: 'step-reopen', stepKey: step.key }]).then(() => setOpenKey(step.key))} onMove={(direction) => moveStep(step, direction)} />
              )}
            </li>
          ))}
        </ol>
      )}
      <div className={styles.jot}><JotBox compact /></div>
    </div>
  );

  return (
    <>
      <BookPages
        leftLabel="Player circle"
        rightLabel="Tonight's steps"
        left={
          <GameLeftPage
            activeSeats={current?.seat !== null && current?.seat !== undefined ? [current.seat] : []}
            selectedSeats={draft.players ?? []}
            onSelect={takesPlayers ? selectSeat : undefined}
            selectLabel={takesPlayers?.prompt}
            footer={
              <div>
                <TurnOnSound />
                <Button size="small" onClick={() => void sound.toggleLoop('night')} aria-keyshortcuts="Space">{sound.playing.night ? 'Pause night sounds' : 'Play night sounds'}</Button>
              </div>
            }
          />
        }
        right={right}
      />
      {showing && <ShowCardOverlay cards={showing} state={state} onClose={() => setShowing(null)} />}
    </>
  );
}

function AddStep({ afterKey, night, onAdd }: { afterKey: string | null; night: number; onAdd(label: string, afterKey: string | null): void }) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  void night;
  if (!adding) return <Button size="small" tone="quiet" onClick={() => setAdding(true)}>Add a step</Button>;
  return (
    <form className={styles.addStep} onSubmit={(event) => { event.preventDefault(); if (label.trim()) onAdd(label.trim(), afterKey); setLabel(''); setAdding(false); }}>
      <input type="text" value={label} autoFocus placeholder="What to do" aria-label="New step" onChange={(event) => setLabel(event.target.value)} />
      <Button size="small" type="submit">Add</Button>
      <Button size="small" tone="quiet" onClick={() => setAdding(false)}>Cancel</Button>
    </form>
  );
}
