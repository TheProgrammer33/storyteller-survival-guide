// Applies one event to the game state. Pure: returns a new state and never changes the old one.
import type { EngineEvent } from '../events';
import { hasBoundaryPassed } from '../phase';
import type { GameState, PlayerState } from '../types';

function updatePlayer(state: GameState, seat: number, change: (player: PlayerState) => PlayerState): GameState {
  return { ...state, players: state.players.map((player) => (player.seat === seat ? change(player) : player)) };
}

function applyPhase(state: GameState, event: Extract<EngineEvent, { type: 'phase' }>): GameState {
  const effects = state.effects.filter((effect) => !effect.endsAt || !hasBoundaryPassed(effect.endsAt, event.phase));
  return { ...state, phase: event.phase, effects };
}

function applyDeath(state: GameState, event: Extract<EngineEvent, { type: 'death' }>): GameState {
  const record = { seat: event.seat, cause: event.cause, phase: state.phase, sourceCharacterId: event.sourceCharacterId, note: event.note };
  const withRecord = { ...state, deaths: [...state.deaths, record] };
  return updatePlayer(withRecord, event.seat, (player) => ({ ...player, alive: false }));
}

function applyNomination(state: GameState, event: Extract<EngineEvent, { type: 'nomination' }>): GameState {
  const today = state.nominations[event.day] ?? [];
  const nomination = {
    nominator: event.nominator, nominee: event.nominee, voters: event.voters, voteCount: event.voteCount,
    ghostVoters: event.ghostVoters, isExile: event.isExile,
  };
  const withNomination = { ...state, nominations: { ...state.nominations, [event.day]: [...today, nomination] } };
  return {
    ...withNomination,
    players: withNomination.players.map((player) =>
      event.ghostVoters.includes(player.seat) ? { ...player, ghostVoteUsed: true } : player,
    ),
  };
}

type Handler = (state: GameState, event: never) => GameState;

const handlers: { [Type in EngineEvent['type']]: (state: GameState, event: Extract<EngineEvent, { type: Type }>) => GameState } = {
  phase: applyPhase,
  step: (state, event) => ({
    ...state,
    steps: {
      ...state.steps,
      [event.stepKey]: { stepKey: event.stepKey, status: event.status, choice: event.choice, result: event.result, trueAnswer: event.trueAnswer, shown: event.shown, falseInfo: event.falseInfo },
    },
  }),
  'step-reopen': (state, event) => {
    const steps = { ...state.steps };
    delete steps[event.stepKey];
    return { ...state, steps };
  },
  'step-added': (state, event) => ({
    ...state,
    addedSteps: [...state.addedSteps, { stepKey: event.stepKey, label: event.label, afterKey: event.afterKey, night: event.night }],
  }),
  'step-moved': (state, event) => ({ ...state, movedSteps: { ...state.movedSteps, [event.stepKey]: event.afterKey } }),
  death: applyDeath,
  survive: (state, event) => ({ ...state, survivals: [...state.survivals, { seat: event.seat, phase: state.phase, reason: event.reason }] }),
  revive: (state, event) => {
    const revived = { ...state, revivals: [...state.revivals, { seat: event.seat, phase: state.phase }] };
    return updatePlayer(revived, event.seat, (player) => ({ ...player, alive: true, apparentlyDead: false }));
  },
  effect: (state, event) => ({ ...state, effects: [...state.effects.filter((effect) => effect.id !== event.effect.id), event.effect] }),
  'effect-end': (state, event) => ({ ...state, effects: state.effects.filter((effect) => effect.id !== event.effectId) }),
  character: (state, event) =>
    updatePlayer(state, event.seat, (player) => ({
      ...player,
      characterId: event.characterId,
      alignment: event.alignment ?? player.alignment,
      believedId: event.believedId === undefined ? player.believedId : event.believedId,
      abilityUsed: false,
    })),
  alignment: (state, event) => updatePlayer(state, event.seat, (player) => ({ ...player, alignment: event.alignment })),
  'ability-used': (state, event) => updatePlayer(state, event.seat, (player) => ({ ...player, abilityUsed: event.used })),
  flag: (state, event) =>
    updatePlayer(state, event.seat, (player) => ({
      ...player,
      flags: { ...player.flags, [event.key]: event.value },
      apparentlyDead: event.key === 'apparentlyDead' ? Boolean(event.value) : player.apparentlyDead,
    })),
  tag: (state, event) =>
    updatePlayer(state, event.seat, (player) => ({
      ...player,
      tags: event.on ? [...new Set([...player.tags, event.tag])] : player.tags.filter((tag) => tag !== event.tag),
    })),
  nomination: applyNomination,
  execution: (state, event) => ({
    ...state,
    executions: { ...state.executions, [event.day]: { seat: event.seat, died: event.died } },
  }),
  'day-action': (state, event) => ({
    ...state,
    dayActions: [...state.dayActions, { day: event.day, kind: event.kind, seat: event.seat, choice: event.choice, result: event.result }],
  }),
  'ghost-vote': (state, event) => updatePlayer(state, event.seat, (player) => ({ ...player, ghostVoteUsed: event.used })),
  acknowledge: (state, event) => ({ ...state, acknowledged: [...state.acknowledged, event.key] }),
  'game-end': (state, event) => ({ ...state, ended: { winner: event.winner, reason: event.reason } }),
  'game-reopen': (state) => ({ ...state, ended: null }),
};

/** Applies one event (spec section 11: game state is built from an ordered list of events). */
export function reduce(state: GameState, event: EngineEvent): GameState {
  const handler = handlers[event.type] as Handler | undefined;
  if (!handler) return state;
  const next = handler(state, event as never);
  return { ...next, eventCount: state.eventCount + 1 };
}
