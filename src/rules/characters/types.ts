// The contract every character module follows (spec section 11: one module per full-help character).
import type { EngineEvent } from '../events';
import type { NightStep } from '../night/nightStep';
import type { Choice, DeathCause, Effect, GameState, PlayerState, StepRecord } from '../types';

export type InputSpec =
  | {
      kind: 'players';
      count: number;
      minimum?: number;
      allowSelf: boolean;
      livingOnly: boolean;
      prompt: string;
      /** After choosing, pick one of the chosen players (stored as choice.number = seat). */
      pickOne?: { prompt: string; includeSelf?: boolean };
      /** Also ask a yes/no question (stored as choice.yesNo). */
      yesNoPrompt?: string;
      /** Exclude players who are not Townsfolk etc. — a hint shown to the owner, not enforced. */
      hint?: string;
      /** After choosing, the characters you show, one select each (stored as choice.characterIds). */
      shownCharacters?: { label: string; teams: string[] }[];
    }
  | { kind: 'character'; prompt: string; teams?: string[]; notInPlay?: boolean; goodOnly?: boolean }
  | { kind: 'players-and-character'; count: number; allowSelf: boolean; livingOnly: boolean; prompt: string; goodOnly?: boolean; notInPlay?: boolean }
  | { kind: 'number'; prompt: string }
  | { kind: 'yes-no'; prompt: string }
  | { kind: 'text'; prompt: string }
  | { kind: 'statements'; count: number; prompt: string };

export interface PromptAction {
  label: string;
  events: EngineEvent[];
  tone?: 'primary' | 'danger' | 'normal';
}

/** Something the site worked out, with its reasons, and optional one-click actions (spec section 8, step card 4). */
export interface Finding {
  key: string;
  headline: string;
  reasons: string[];
  actions: PromptAction[];
  tone: 'death' | 'info' | 'warning';
}

/** The true answer for an information character, and whether false information is allowed or required. */
export interface InfoAnswer {
  trueAnswer: string;
  reasons: string[];
  falseAllowed: boolean;
  falseRequired: boolean;
  falseReasons: string[];
  /** Whether what the owner entered differs from the truth, when the site can tell; null when it can't. */
  enteredIsFalse?: boolean | null;
}

export type ShowCard =
  | { kind: 'you-are'; characterId: string }
  | { kind: 'this-player-is'; characterId: string }
  | { kind: 'one-of'; characterIds: string[] }
  | { kind: 'minions'; seats: number[] }
  | { kind: 'demon'; seats: number[] }
  | { kind: 'bluffs'; characterIds: string[] }
  | { kind: 'selected-you'; characterId: string }
  | { kind: 'number'; value: number }
  | { kind: 'yes-no'; value: boolean }
  | { kind: 'text'; text: string };

export interface StepContext {
  state: GameState;
  step: NightStep;
  actor: PlayerState | undefined;
  night: number;
  isFirstNight: boolean;
  choice: Choice;
  record: StepRecord | undefined;
  /** True if the actor's ability does not really work: drunk, poisoned, or not truly this character. */
  impaired: boolean;
}

export interface ProtectionCheck {
  protects: boolean;
  kind: 'cannot-die' | 'safe-from-demon' | 'survives-execution' | 'first-death' | 'apparent-death' | 'storyteller-choice';
  reason: string;
}

export interface PendingKill {
  seat: number;
  cause: DeathCause;
  sourceCharacterId: string;
  ignoresProtection?: boolean;
  note?: string;
}

export interface NightBehaviour {
  wakeCheck?(context: StepContext): { wakes: boolean; reason: string } | null;
  /**
   * For characters that wake because they died tonight (Ravenkeeper, Sage): which kills count. A kill chosen earlier
   * tonight but not yet confirmed at Dawn then wakes them too, since the night order is what decides.
   */
  wakesWhenKilled?: 'any' | DeathCause[];
  instruction?(context: StepContext): string;
  input?(context: StepContext): InputSpec | null;
  findings?(context: StepContext): Finding[];
  trueAnswer?(context: StepContext): InfoAnswer | null;
  resolve?(context: StepContext): EngineEvent[];
  result?(context: StepContext): string;
  pendingKills?(context: StepContext): PendingKill[];
  showCards?(context: StepContext): ShowCard[];
}

export interface Prompt {
  key: string;
  title: string;
  text: string;
  reasons: string[];
  actions: PromptAction[];
  tone: 'death' | 'info' | 'warning';
}

export interface DayActionSpec {
  label: string;
  input: InputSpec;
  describe(state: GameState, actor: PlayerState, choice: Choice): { result: string; findings: Finding[] };
}

export interface CharacterModule {
  id: string;
  ongoingEffects?(state: GameState, owner: PlayerState): Effect[];
  protection?(state: GameState, owner: PlayerState, target: PlayerState, cause: DeathCause): ProtectionCheck | null;
  night?: NightBehaviour;
  reactions?(state: GameState, owner: PlayerState): Prompt[];
  dayAction?: DayActionSpec;
  /** Short reminders shown on the seat or step: "Ghost vote used", "Used". */
  statusNotes?(state: GameState, owner: PlayerState): string[];
}
