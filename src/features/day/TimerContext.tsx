// The day timer, based on clock time so a sleeping tab does not slow it (spec section 9, Timer).
// It keeps running behind the cover and on other tabs. The screen stays awake while it runs.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSettings } from '../../data/settingsStore';
import { useSound } from '../sound/SoundContext';

export type TimerKind = 'day' | 'talk';

export interface TimerControls {
  kind: TimerKind;
  total: number;
  remaining: number;
  running: boolean;
  /** True after the timer reached zero and the bell rang. */
  finished: boolean;
  start(): void;
  pause(): void;
  toggle(): void;
  add(seconds: number): void;
  reset(kind: TimerKind, seconds?: number, autoStart?: boolean): void;
  ringNow(): void;
}

const TimerContext = createContext<TimerControls | null>(null);

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const sound = useSound();
  const [kind, setKind] = useState<TimerKind>('day');
  const [total, setTotal] = useState(settings.dayTimerSeconds);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [pausedRemaining, setPausedRemaining] = useState(settings.dayTimerSeconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);
  const wakeLock = useRef<WakeLockSentinelLike | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    if (!touched.current && endAt === null) {
      setTotal(settings.dayTimerSeconds);
      setPausedRemaining(settings.dayTimerSeconds * 1000);
    }
  }, [settings.dayTimerSeconds, endAt]);

  const running = endAt !== null;
  const remainingMs = running ? Math.max(0, endAt - now) : pausedRemaining;

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (running && remainingMs <= 0) {
      setEndAt(null);
      setPausedRemaining(0);
      setFinished(true);
      if (kind === 'day') sound.stopLoop('day', 3);
      void sound.ringBell();
    }
  }, [running, remainingMs, kind, sound]);

  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> } };
    if (running && nav.wakeLock) {
      void nav.wakeLock.request('screen').then((lock) => {
        wakeLock.current = lock;
      }).catch(() => undefined);
    }
    return () => {
      void wakeLock.current?.release().catch(() => undefined);
      wakeLock.current = null;
    };
  }, [running]);

  const start = useCallback(() => {
    touched.current = true;
    if (pausedRemaining <= 0) return;
    setFinished(false);
    setNow(Date.now());
    setEndAt(Date.now() + pausedRemaining);
    if (kind === 'day') void sound.startLoop('day');
  }, [pausedRemaining, kind, sound]);

  const pause = useCallback(() => {
    if (endAt === null) return;
    setPausedRemaining(Math.max(0, endAt - Date.now()));
    setEndAt(null);
    if (kind === 'day') sound.stopLoop('day', 1);
  }, [endAt, kind, sound]);

  const value = useMemo<TimerControls>(() => ({
    kind,
    total,
    remaining: Math.ceil(remainingMs / 1000),
    running,
    finished,
    start,
    pause,
    toggle: () => (running ? pause() : start()),
    add: (seconds) => {
      touched.current = true;
      setFinished(false);
      setTotal((value) => value + seconds);
      if (endAt !== null) setEndAt(endAt + seconds * 1000);
      else setPausedRemaining((value) => value + seconds * 1000);
    },
    reset: (nextKind, seconds, autoStart = false) => {
      const length = seconds ?? (nextKind === 'day' ? settings.dayTimerSeconds : settings.talkTimerSeconds);
      touched.current = nextKind !== 'day' || seconds !== undefined;
      if (endAt !== null && kind === 'day') sound.stopLoop('day', 1);
      setKind(nextKind);
      setTotal(length);
      setPausedRemaining(length * 1000);
      setFinished(false);
      if (autoStart) {
        setNow(Date.now());
        setEndAt(Date.now() + length * 1000);
        if (nextKind === 'day') void sound.startLoop('day');
      } else {
        setEndAt(null);
      }
    },
    ringNow: () => {
      if (kind === 'day') sound.stopLoop('day', 2);
      setEndAt(null);
      setPausedRemaining(0);
      setFinished(true);
      void sound.ringBell();
    },
  }), [kind, total, remainingMs, running, finished, start, pause, endAt, settings.dayTimerSeconds, settings.talkTimerSeconds, sound]);

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerControls {
  const value = useContext(TimerContext);
  if (!value) throw new Error('useTimer must be used inside TimerProvider');
  return value;
}
