// Sweetheart: when they die, 1 player is drunk from now on.
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import type { CharacterModule } from '../types';

export const sweetheartModule: CharacterModule = {
  id: 'sweetheart',
  reactions: (state, owner) =>
    indexedDeaths(state)
      .filter(({ death }) => death.seat === owner.seat)
      .map(({ index }) => `sweetheart:${index}`)
      .filter((key) => !isAcknowledged(state, key))
      .map((key) => ({
        key,
        title: 'The Sweetheart died',
        text: 'Choose 1 player who is drunk from now on.',
        reasons: ['This works even though the Sweetheart is dead. Storyteller decides who.'],
        tone: 'warning',
        actions: [
          ...state.players.filter((player) => player.seat !== owner.seat).map((player) => ({
            label: player.name,
            events: [
              { type: 'effect' as const, effect: { id: `sweetheart:${player.seat}`, kind: 'drunk' as const, target: player.seat, source: { seat: owner.seat, characterId: 'sweetheart' }, endsAt: null, endsOnSourceDeath: false, pausesWhileSourceImpaired: false, label: 'Drunk for the rest of the game' } },
              { type: 'acknowledge' as const, key },
            ],
          })),
          { label: 'Not now', events: [{ type: 'acknowledge' as const, key }] },
        ],
      })),
};
