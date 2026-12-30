// Web Audio playback: seamless loops with a short crossfade, separate volumes, fades, and a bell (spec section 15).
import { tuning } from '../../config/tuning';

export type LoopSlot = 'day' | 'night';
export type SoundSlot = LoopSlot | 'bell';

interface LoopPlayer {
  gain: GainNode;
  timer: number | undefined;
  sources: AudioBufferSourceNode[];
  stopped: boolean;
}

export class AudioEngine {
  private context: AudioContext | undefined;
  private buffers = new Map<SoundSlot, AudioBuffer>();
  private loops = new Map<LoopSlot, LoopPlayer>();
  private volumes: Record<SoundSlot, number> = { day: 0.6, night: 0.6, bell: 0.8 };
  private loaders = new Map<SoundSlot, () => Promise<ArrayBuffer>>();
  onStateChange: (() => void) | undefined;

  /** Sets where a slot's sound comes from; undefined leaves the slot silent. */
  setLoader(slot: SoundSlot, loader: (() => Promise<ArrayBuffer>) | undefined): void {
    if (loader) this.loaders.set(slot, loader);
    else this.loaders.delete(slot);
    this.buffers.delete(slot);
  }

  private ensureContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
      this.context.addEventListener('statechange', () => this.onStateChange?.());
    }
    return this.context;
  }

  /** True once the browser allows sound (after a click). */
  get unlocked(): boolean {
    return this.context?.state === 'running';
  }

  async unlock(): Promise<boolean> {
    const context = this.ensureContext();
    if (context.state !== 'running') await context.resume().catch(() => undefined);
    return context.state === 'running';
  }

  private async buffer(slot: SoundSlot): Promise<AudioBuffer | undefined> {
    const cached = this.buffers.get(slot);
    if (cached) return cached;
    const loader = this.loaders.get(slot);
    if (!loader) return undefined;
    try {
      const decoded = await this.ensureContext().decodeAudioData(await loader());
      this.buffers.set(slot, decoded);
      return decoded;
    } catch (error) {
      console.warn(`Could not load the ${slot} sound`, error);
      return undefined;
    }
  }

  setVolume(slot: SoundSlot, volume: number): void {
    this.volumes[slot] = volume;
    const loop = slot === 'bell' ? undefined : this.loops.get(slot);
    if (loop && this.context) loop.gain.gain.setTargetAtTime(volume, this.context.currentTime, 0.1);
  }

  isPlaying(slot: LoopSlot): boolean {
    return this.loops.has(slot);
  }

  /** Starts a loop with a fade in. Only one of day or night plays at a time. */
  async startLoop(slot: LoopSlot): Promise<void> {
    const other: LoopSlot = slot === 'day' ? 'night' : 'day';
    this.stopLoop(other);
    if (this.loops.has(slot)) return;
    const context = this.ensureContext();
    const buffer = await this.buffer(slot);
    if (!buffer) return;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(this.volumes[slot], context.currentTime + tuning.soundFadeSeconds);
    gain.connect(context.destination);
    const player: LoopPlayer = { gain, timer: undefined, sources: [], stopped: false };
    this.loops.set(slot, player);
    const crossfade = Math.min(tuning.loopCrossfadeSeconds, buffer.duration / 3);
    const scheduleFrom = (startAt: number) => {
      if (player.stopped) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      const piece = context.createGain();
      piece.gain.setValueAtTime(0, startAt);
      piece.gain.linearRampToValueAtTime(1, startAt + crossfade);
      piece.gain.setValueAtTime(1, startAt + buffer.duration - crossfade);
      piece.gain.linearRampToValueAtTime(0, startAt + buffer.duration);
      source.connect(piece).connect(gain);
      source.start(startAt);
      player.sources.push(source);
      source.addEventListener('ended', () => {
        player.sources = player.sources.filter((candidate) => candidate !== source);
      });
      const nextStart = startAt + buffer.duration - crossfade;
      const wait = Math.max(0, (nextStart - context.currentTime - 1) * 1000);
      player.timer = window.setTimeout(() => scheduleFrom(nextStart), wait);
    };
    scheduleFrom(context.currentTime + 0.05);
    this.onStateChange?.();
  }

  /** Fades a loop out and stops it. */
  stopLoop(slot: LoopSlot, fadeSeconds: number = tuning.soundFadeSeconds): void {
    const player = this.loops.get(slot);
    if (!player || !this.context) return;
    player.stopped = true;
    window.clearTimeout(player.timer);
    const now = this.context.currentTime;
    player.gain.gain.cancelScheduledValues(now);
    player.gain.gain.setValueAtTime(player.gain.gain.value, now);
    player.gain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    for (const source of player.sources) source.stop(now + fadeSeconds + 0.05);
    this.loops.delete(slot);
    this.onStateChange?.();
  }

  async ringBell(): Promise<void> {
    const context = this.ensureContext();
    const buffer = await this.buffer('bell');
    if (!buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = this.volumes.bell;
    source.connect(gain).connect(context.destination);
    source.start();
  }

  /** Plays a few seconds of a slot so the owner can check the volume. */
  async test(slot: SoundSlot): Promise<void> {
    await this.unlock();
    if (slot === 'bell') {
      await this.ringBell();
      return;
    }
    const wasPlaying = this.isPlaying(slot);
    await this.startLoop(slot);
    if (!wasPlaying) window.setTimeout(() => this.stopLoop(slot), 5000);
  }
}
