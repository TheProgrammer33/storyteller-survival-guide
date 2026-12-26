// Building blocks shared by character modules: effects, previous choices, kill findings and info answers.
import { findRole, roleName } from '../../official/roles';
import type { EngineEvent } from '../events';
import { duskAfterNight } from '../phase';
import { checkDeath } from '../status/protection';
import { nameAt, playerAt } from '../status/players';
import type { Boundary, DeathCause, Effect, GameState, PlayerState, StepRecord } from '../types';
import type { Finding, InfoAnswer, StepContext } from './types';
import { joinNames } from '../../utils/text';

/** A new effect from a step's actor. */
export function effectFrom(
  context: StepContext,
  kind: Effect['kind'],
  target: number,
  label: string,
  options: { endsAt?: Boundary | null; endsOnSourceDeath?: boolean; pausesWhileSourceImpaired?: boolean; note?: string } = {},
): Effect {
  return {
    id: `${context.step.key}:${kind}:${target}`,
    kind,
    target,
    source: { seat: context.actor?.seat ?? null, characterId: context.step.actingAs ?? context.step.entryId },
    endsAt: options.endsAt === undefined ? duskAfterNight(context.night) : options.endsAt,
    endsOnSourceDeath: options.endsOnSourceDeath ?? true,
    pausesWhileSourceImpaired: options.pausesWhileSourceImpaired ?? true,
    label,
    note: options.note,
  };
}

/** The recorded choice for this character's step on an earlier night. */
export function choiceOnNight(state: GameState, characterId: string, seat: number | null, night: number): StepRecord | undefined {
  const key = seat === null ? `n${night}:${characterId}` : `n${night}:${characterId}:${seat}`;
  return state.steps[key];
}

/** The most recent earlier night on which this step chose something. */
export function lastChoiceBefore(state: GameState, characterId: string, seat: number | null, night: number): { night: number; record: StepRecord } | undefined {
  for (let earlier = night - 1; earlier >= 1; earlier -= 1) {
    const record = choiceOnNight(state, characterId, seat, earlier);
    if (record && record.status === 'done') return { night: earlier, record };
  }
  return undefined;
}

/** Every step record from a given night. */
export function recordsForNight(state: GameState, night: number): StepRecord[] {
  return Object.values(state.steps).filter((record) => record.stepKey.startsWith(`n${night}:`));
}

/** Names of the chosen players, joined: "Fay and Ivy". */
export function chosenNames(state: GameState, seats: readonly number[] | undefined): string {
  return joinNames((seats ?? []).map((seat) => nameAt(state, seat)));
}

export function heOrThey(): string {
  return 'they';
}

/** Death and survive buttons for a proposed death, with every protector explained. */
export function killFinding(
  state: GameState,
  seat: number,
  cause: DeathCause,
  sourceCharacterId: string,
  headlinePrefix: string,
  options: { ignoresProtection?: boolean; key?: string; afterName?: string } = {},
): Finding {
  const target = playerAt(state, seat);
  const name = target?.name ?? `Seat ${seat + 1}`;
  const check = checkDeath(state, seat, cause, options.ignoresProtection);
  const samePhase = (phase: { kind: string; number: number }) => phase.kind === state.phase.kind && phase.number === state.phase.number;
  const alreadyResolved = state.deaths.some((death) => death.seat === seat && samePhase(death.phase));
  const alreadySurvived = !alreadyResolved && state.survivals.some((survival) => survival.seat === seat && samePhase(survival.phase));
  const deathEvent: EngineEvent = { type: 'death', seat, cause, sourceCharacterId };
  const surviveEvents: EngineEvent[] = [{ type: 'survive', seat, reason: check.reasons.join(' ') }];
  if (check.protectedBy.some((protection) => protection.kind === 'first-death')) {
    surviveEvents.push({ type: 'flag', seat, key: 'foolUsed', value: true });
  }
  if (check.protectedBy.some((protection) => protection.kind === 'apparent-death')) {
    surviveEvents.push({ type: 'flag', seat, key: 'zombuulUsed', value: true }, { type: 'flag', seat, key: 'apparentlyDead', value: true });
  }
  const subject = `${headlinePrefix}${name}${options.afterName ?? ''}`;
  const headline = check.dies ? `${subject} dies now.` : `${subject} does not die.`;
  return {
    key: options.key ?? `kill:${sourceCharacterId}:${seat}`,
    headline: alreadyResolved ? `${name} is already marked dead.` : alreadySurvived ? `${name} survives: you decided so.` : headline,
    reasons: check.reasons,
    tone: check.dies && !alreadySurvived ? 'death' : 'info',
    actions: alreadyResolved || alreadySurvived || (target && !target.alive)
      ? []
      : [
          { label: `Mark ${name} dead`, events: [deathEvent], tone: check.dies ? 'danger' : 'normal' },
          { label: `${name} survives`, events: surviveEvents, tone: 'normal' },
        ],
  };
}

/** Information answer with false-information flags filled in from the step context. */
export function infoAnswer(context: StepContext, trueAnswer: string, reasons: string[] = []): InfoAnswer {
  const falseReasons: string[] = [];
  let falseRequired = false;
  const actor = context.actor;
  if (actor) {
    const vortox = context.state.players.find((player) => player.characterId === 'vortox' && player.alive);
    const actingTeamTownsfolk = actor.characterId && context.step.actingAs === actor.characterId;
    if (vortox && actingTeamTownsfolk && isTownsfolkCharacter(context.step.actingAs)) {
      falseRequired = true;
      falseReasons.push('A Vortox is in play: Townsfolk information must be false.');
    }
  }
  if (context.impaired && actor) {
    falseReasons.push(`${actor.name}'s ability is not working, so false information is allowed.`);
  }
  return { trueAnswer, reasons, falseAllowed: falseReasons.length > 0, falseRequired, falseReasons };
}

function isTownsfolkCharacter(characterId: string | null): boolean {
  return characterId ? roleTeam(characterId) === 'townsfolk' : false;
}

function roleTeam(characterId: string) {
  return findRole(characterId)?.team;
}

/** "the Imp" style label. */
export function theCharacter(characterId: string): string {
  return `the ${roleName(characterId)}`;
}

/** A player's real character label, "the Recluse", or "no character". */
export function realCharacterLabel(player: PlayerState | undefined): string {
  return player?.characterId ? theCharacter(player.characterId) : 'no character';
}
