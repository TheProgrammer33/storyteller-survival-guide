// The current game, shared by Setup, Night, Day and Notes: its records, engine state and actions.
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { appendEvents, engineEvents, loadGame, setupFromBundle, undoLastAction, type GameBundle } from '../../data/gameSession';
import { useLive } from '../../data/useLive';
import { useSettings } from '../../data/settingsStore';
import type { EngineEvent } from '../../rules/events';
import { buildState } from '../../rules/state/buildState';
import type { GameSetup } from '../../rules/state/gameSetup';
import type { GameState } from '../../rules/types';

export interface GameContextValue {
  gameId: string | null;
  bundle: GameBundle | undefined;
  loading: boolean;
  setup: GameSetup | undefined;
  state: GameState | undefined;
  events: EngineEvent[];
  dispatch(events: readonly EngineEvent[]): Promise<void>;
  undo(): Promise<number>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const gameId = settings.currentGameId;
  const loaded = useLive(async () => ({ id: gameId, bundle: gameId ? await loadGame(gameId) : undefined }), [gameId]);
  const bundle = loaded?.id === gameId ? loaded.bundle : undefined;
  const loading = loaded === undefined || loaded.id !== gameId;
  const derived = useMemo(() => {
    if (!bundle || bundle.seats.length === 0) return { setup: bundle ? setupFromBundle(bundle) : undefined, state: undefined, events: [] as EngineEvent[] };
    const setup = setupFromBundle(bundle);
    const events = engineEvents(bundle.events);
    return { setup, events, state: buildState(setup, events) };
  }, [bundle]);
  const dispatch = useCallback(async (events: readonly EngineEvent[]) => {
    if (gameId) await appendEvents(gameId, events);
  }, [gameId]);
  const undo = useCallback(async () => (gameId ? undoLastAction(gameId) : 0), [gameId]);
  const value = useMemo<GameContextValue>(() => ({ gameId, bundle, loading, ...derived, dispatch, undo }), [gameId, bundle, loading, derived, dispatch, undo]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame must be used inside GameProvider');
  return value;
}
