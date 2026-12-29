// Core types of the rules engine: phases, players, effects and the derived game state (spec section 11).
import type { SetupCharacter } from '../data/schemas/game';

export type Alignment = 'good' | 'evil';

/** Night 1 is the first night; day 1 follows it. */
export interface Phase {
  kind: 'setup' | 'night' | 'day';
  number: number;
}

/** A moment when effects can end: dawn after night N, or dusk after day N. */
export interface Boundary {
  at: 'dawn' | 'dusk';
  number: number;
}

export type EffectKind =
  | 'poisoned'
  | 'drunk'
  | 'safe-from-demon'
  | 'cannot-die'
  | 'survives-execution'
  | 'mad'
  | 'cursed'
  | 'master'
  | 'penalty'
  | 'marker';

/** Something applied to a player by a character (or the Storyteller), with when it ends. */
export interface Effect {
  id: string;
  kind: EffectKind;
  target: number;
  source: { seat: number | null; characterId: string } | null;
  endsAt: Boundary | null;
  endsOnSourceDeath: boolean;
  pausesWhileSourceImpaired: boolean;
  label: string;
  note?: string;
}

export interface PlayerState {
  seat: number;
  name: string;
  characterId: string | null;
  believedId: string | null;
  alignment: Alignment;
  alive: boolean;
  /** True for the Zombuul after its first death: it registers as dead but lives. */
  apparentlyDead: boolean;
  ghostVoteUsed: boolean;
  isTraveller: boolean;
  abilityUsed: boolean;
  tags: string[];
  flags: Record<string, string | number | boolean>;
}

/** What the owner entered for a night step or day ability. */
export interface Choice {
  players?: number[];
  characterId?: string;
  /** Several characters shown at once, such as the Dreamer's good and evil character. */
  characterIds?: string[];
  number?: number;
  yesNo?: boolean;
  text?: string;
  /** Statements told to a player, each marked true or not, such as the Savant's two. */
  statements?: { text: string; isTrue: boolean }[];
}

export interface StepRecord {
  stepKey: string;
  status: 'done' | 'skipped';
  choice: Choice;
  result: string;
  trueAnswer?: string;
  /** Free text from older logs, before the false-information tick replaced it. */
  shown?: string;
  /** The owner ticked that the information shown was false (Mathematician). */
  falseInfo?: boolean;
}

export interface Nomination {
  nominator: number | null;
  nominee: number;
  voters: number[];
  voteCount: number;
  ghostVoters: number[];
  isExile: boolean;
}

export interface DeathRecord {
  seat: number;
  cause: DeathCause;
  phase: Phase;
  sourceCharacterId?: string;
  note?: string;
}

export type DeathCause = 'demon' | 'execution' | 'ability' | 'storyteller' | 'exile' | 'nomination';

export interface GameState {
  phase: Phase;
  playerCount: number;
  players: PlayerState[];
  effects: Effect[];
  setupCharacters: SetupCharacter[];
  demonBluffs: string[];
  fabled: string[];
  scriptEdition: string;
  steps: Record<string, StepRecord>;
  addedSteps: { stepKey: string; label: string; afterKey: string | null; night: number }[];
  movedSteps: Record<string, string | null>;
  deaths: DeathRecord[];
  revivals: { seat: number; phase: Phase }[];
  /** Proposed deaths the owner decided against, so the same finding is not raised again this phase. */
  survivals: { seat: number; phase: Phase; reason: string }[];
  nominations: Record<number, Nomination[]>;
  executions: Record<number, { seat: number | null; died: boolean }>;
  dayActions: { day: number; kind: string; seat: number | null; choice: Choice; result: string }[];
  acknowledged: string[];
  ended: { winner: Alignment | null; reason: string } | null;
  eventCount: number;
}
