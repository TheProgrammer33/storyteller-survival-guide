// The events a game is built from. Each is stored as a GameEvent record (type + payload).
import type { Alignment, Choice, DeathCause, Effect, Phase } from './types';

export type EngineEvent =
  | { type: 'phase'; phase: Phase }
  | { type: 'step'; stepKey: string; status: 'done' | 'skipped'; choice: Choice; result: string; trueAnswer?: string; shown?: string; falseInfo?: boolean }
  | { type: 'step-reopen'; stepKey: string }
  | { type: 'step-added'; stepKey: string; label: string; afterKey: string | null; night: number }
  | { type: 'step-moved'; stepKey: string; afterKey: string | null }
  | { type: 'death'; seat: number; cause: DeathCause; sourceCharacterId?: string; note?: string }
  | { type: 'survive'; seat: number; reason: string }
  | { type: 'revive'; seat: number; reason: string }
  | { type: 'effect'; effect: Effect }
  | { type: 'effect-end'; effectId: string }
  | { type: 'character'; seat: number; characterId: string; alignment?: Alignment; believedId?: string | null }
  | { type: 'alignment'; seat: number; alignment: Alignment }
  | { type: 'ability-used'; seat: number; used: boolean }
  | { type: 'flag'; seat: number; key: string; value: string | number | boolean }
  | { type: 'tag'; seat: number; tag: string; on: boolean }
  | { type: 'nomination'; day: number; nominator: number | null; nominee: number; voters: number[]; voteCount: number; ghostVoters: number[]; isExile: boolean }
  | { type: 'execution'; day: number; seat: number | null; died: boolean; reason?: string }
  | { type: 'day-action'; day: number; kind: string; seat: number | null; choice: Choice; result: string }
  | { type: 'ghost-vote'; seat: number; used: boolean }
  | { type: 'acknowledge'; key: string }
  | { type: 'game-end'; winner: Alignment | null; reason: string }
  | { type: 'game-reopen' };

export type EngineEventType = EngineEvent['type'];

/** Converts a stored payload back into an engine event. Unknown types are ignored by the reducer. */
export function eventFromRecord(type: string, payload: Record<string, unknown>): EngineEvent {
  return { ...payload, type } as EngineEvent;
}

/** Splits an engine event into its stored type and payload. */
export function eventToRecord(event: EngineEvent): { type: string; payload: Record<string, unknown> } {
  const { type, ...payload } = event;
  return { type, payload };
}
