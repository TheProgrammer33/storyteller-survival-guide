// Vortox: kills each night after the first; Townsfolk information is false; evil wins on a day with no execution.
import { demonKillBehaviour } from '../demonKill';
import type { CharacterModule } from '../types';

export const vortoxModule: CharacterModule = {
  id: 'vortox',
  night: demonKillBehaviour('vortox', 1),
};
