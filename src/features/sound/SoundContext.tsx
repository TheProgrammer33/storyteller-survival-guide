// Sound for the whole app: owner files from Settings, or the bundled generated sounds.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { repositories } from '../../data/repositories';
import { useSettings } from '../../data/settingsStore';
import { useLive } from '../../data/useLive';
import { AudioEngine, type LoopSlot, type SoundSlot } from './audioEngine';

export interface SoundControls {
  unlocked: boolean;
  unlock(): Promise<boolean>;
  playing: Record<LoopSlot, boolean>;
  startLoop(slot: LoopSlot): Promise<void>;
  stopLoop(slot: LoopSlot, fadeSeconds?: number): void;
  toggleLoop(slot: LoopSlot): Promise<void>;
  ringBell(): Promise<void>;
  test(slot: SoundSlot): Promise<void>;
}

const SoundContext = createContext<SoundControls | null>(null);

export function SoundProvider({ children }: { children: ReactNode }) {
  const [engine] = useState(() => new AudioEngine());
  const [version, setVersion] = useState(0);
  const settings = useSettings();
  const tracks = useLive(() => repositories.audioTracks.list(), []);

  useEffect(() => {
    engine.onStateChange = () => setVersion((value) => value + 1);
  }, [engine]);

  useEffect(() => {
    for (const slot of ['day', 'night', 'bell'] as const) {
      const track = tracks?.find((candidate) => candidate.slot === slot);
      engine.setLoader(slot, track ? () => track.bytes.arrayBuffer() : () => fetch(`./sounds/${slot}.wav`).then((response) => response.arrayBuffer()));
    }
  }, [engine, tracks]);

  useEffect(() => {
    engine.setVolume('day', settings.dayVolume);
    engine.setVolume('night', settings.nightVolume);
    engine.setVolume('bell', settings.bellVolume);
  }, [engine, settings.dayVolume, settings.nightVolume, settings.bellVolume]);

  const value = useMemo<SoundControls>(() => {
    void version;
    return {
      unlocked: engine.unlocked,
      unlock: () => engine.unlock(),
      playing: { day: engine.isPlaying('day'), night: engine.isPlaying('night') },
      startLoop: async (slot) => {
        await engine.unlock();
        await engine.startLoop(slot);
      },
      stopLoop: (slot, fadeSeconds) => engine.stopLoop(slot, fadeSeconds),
      toggleLoop: async (slot) => {
        if (engine.isPlaying(slot)) engine.stopLoop(slot);
        else {
          await engine.unlock();
          await engine.startLoop(slot);
        }
      },
      ringBell: async () => {
        await engine.unlock();
        await engine.ringBell();
      },
      test: (slot) => engine.test(slot),
    };
  }, [engine, version]);

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound(): SoundControls {
  const value = useContext(SoundContext);
  if (!value) throw new Error('useSound must be used inside SoundProvider');
  return value;
}
