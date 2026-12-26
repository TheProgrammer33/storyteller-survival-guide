// No Dashii: kills each night after the first; its 2 nearest Townsfolk neighbors are poisoned.
import { nearestOfTeam } from '../../status/neighbors';
import { demonKillBehaviour } from '../demonKill';
import type { CharacterModule } from '../types';

export const nodashiiModule: CharacterModule = {
  id: 'nodashii',
  night: demonKillBehaviour('nodashii', 1),
  ongoingEffects: (state, owner) =>
    nearestOfTeam(state, owner.seat, 'townsfolk').map((neighbor) => ({
      id: `nodashii:${owner.seat}:${neighbor.seat}`,
      kind: 'poisoned',
      target: neighbor.seat,
      source: { seat: owner.seat, characterId: 'nodashii' },
      endsAt: null,
      endsOnSourceDeath: true,
      pausesWhileSourceImpaired: true,
      label: 'Poisoned (nearest Townsfolk to the No Dashii)',
    })),
};
