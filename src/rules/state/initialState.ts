// Builds the game state before any event: everyone alive, alignments from their characters.
import { findRole, isEvilTeam } from '../../official/roles';
import { setupPhase } from '../phase';
import type { GameState, PlayerState } from '../types';
import type { GameSetup, SetupSeat } from './gameSetup';

function startingAlignment(seat: SetupSeat, setup: GameSetup): 'good' | 'evil' {
  if (seat.isTraveller) return seat.travellerAlignment ?? 'good';
  const bountyHunter = setup.characters.find((character) => character.characterId === 'bountyhunter');
  if (bountyHunter?.evilTownsfolkSeat === seat.index) return 'evil';
  const role = seat.characterId ? findRole(seat.characterId) : undefined;
  return role && isEvilTeam(role.team) ? 'evil' : 'good';
}

function startingPlayer(seat: SetupSeat, setup: GameSetup): PlayerState {
  return {
    seat: seat.index,
    name: seat.name,
    characterId: seat.characterId,
    believedId: seat.believedId,
    alignment: startingAlignment(seat, setup),
    alive: true,
    apparentlyDead: false,
    ghostVoteUsed: false,
    isTraveller: seat.isTraveller,
    abilityUsed: false,
    tags: [],
    flags: {},
  };
}

/** The state at setup, before night 1 (spec section 11: state is built from setup plus events). */
export function initialState(setup: GameSetup): GameState {
  const seats = [...setup.seats].sort((first, second) => first.index - second.index);
  return {
    phase: setupPhase,
    playerCount: setup.playerCount,
    players: seats.map((seat) => startingPlayer(seat, setup)),
    effects: [],
    setupCharacters: setup.characters,
    demonBluffs: setup.demonBluffs,
    fabled: setup.fabled,
    scriptEdition: setup.scriptEdition,
    steps: {},
    addedSteps: [],
    movedSteps: {},
    deaths: [],
    revivals: [],
    survivals: [],
    nominations: {},
    executions: {},
    dayActions: [],
    acknowledged: [],
    ended: null,
    eventCount: 0,
  };
}
