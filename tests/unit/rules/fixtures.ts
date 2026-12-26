// Test helpers: build a game from "Name Character" pairs and play events through the engine.
import { roleName } from '../../../src/official/roles';
import type { EngineEvent } from '../../../src/rules/events';
import { buildNightSteps } from '../../../src/rules/night/buildSteps';
import { completeStep } from '../../../src/rules/night/completeStep';
import { buildState } from '../../../src/rules/state/buildState';
import type { GameSetup } from '../../../src/rules/state/gameSetup';
import type { SetupCharacter } from '../../../src/data/schemas/game';
import type { Choice, GameState } from '../../../src/rules/types';

export interface TestSeat { name: string; characterId: string; believedId?: string }

export class TestGame {
  readonly setup: GameSetup;
  readonly events: EngineEvent[] = [];

  constructor(edition: string, seats: TestSeat[], characters: SetupCharacter[] = []) {
    this.setup = {
      scriptEdition: edition,
      playerCount: seats.length,
      characters: characters.length ? characters : seats.map((seat) => ({ characterId: seat.characterId })),
      demonBluffs: [],
      fabled: [],
      seats: seats.map((seat, index) => ({
        index, name: seat.name, characterId: seat.characterId, believedId: seat.believedId ?? null,
        isTraveller: false, travellerAlignment: null,
      })),
    };
  }

  get state(): GameState {
    return buildState(this.setup, this.events);
  }

  seat(name: string): number {
    const seat = this.setup.seats.find((entry) => entry.name === name);
    if (!seat) throw new Error(`No seat ${name}`);
    return seat.index;
  }

  apply(...events: EngineEvent[]): this {
    this.events.push(...events);
    return this;
  }

  nextPhase(): this {
    const phase = this.state.phase;
    const next = phase.kind === 'setup' ? { kind: 'night' as const, number: 1 }
      : phase.kind === 'night' ? { kind: 'day' as const, number: phase.number } : { kind: 'night' as const, number: phase.number + 1 };
    return this.apply({ type: 'phase', phase: next });
  }

  step(characterId: string, playerName?: string) {
    const steps = buildNightSteps(this.state);
    const step = steps.find((entry) => entry.entryId === characterId && (!playerName || entry.playerName === playerName));
    if (!step) throw new Error(`No ${roleName(characterId)} step tonight. Steps: ${steps.map((entry) => entry.key).join(', ')}`);
    return step;
  }

  /** Completes a step with players chosen by name and other choice fields. */
  act(characterId: string, chosenNames: string[] = [], extra: Choice = {}, playerName?: string): this {
    const step = this.step(characterId, playerName);
    const choice: Choice = { ...extra, players: chosenNames.map((name) => this.seat(name)) };
    return this.apply(...completeStep(this.state, step, choice));
  }
}

export const workedExampleSeats: TestSeat[] = [
  { name: 'Ash', characterId: 'moonchild' },
  { name: 'Bea', characterId: 'innkeeper' },
  { name: 'Cal', characterId: 'devilsadvocate' },
  { name: 'Dot', characterId: 'grandmother' },
  { name: 'Eli', characterId: 'exorcist' },
  { name: 'Fay', characterId: 'gossip' },
  { name: 'Gus', characterId: 'goon' },
  { name: 'Ivy', characterId: 'tealady' },
  { name: 'Jon', characterId: 'pukka' },
];
