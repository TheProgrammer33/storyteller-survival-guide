// Zombuul: kills only if nobody died today; the first time it dies, it lives but registers as dead.
import { abilityFails } from '../../status/impairment';
import { deathsDuring } from '../../status/timeline';
import { demonKillBehaviour } from '../demonKill';
import type { CharacterModule } from '../types';

const base = demonKillBehaviour('zombuul', 1);

export const zombuulModule: CharacterModule = {
  id: 'zombuul',
  night: {
    ...base,
    wakeCheck: (context) => {
      const baseCheck = base.wakeCheck?.(context);
      if (baseCheck) return baseCheck;
      const day = context.night - 1;
      return deathsDuring(context.state, 'day', day).length > 0
        ? { wakes: false, reason: 'Someone died today, so the Zombuul does not wake.' }
        : null;
    },
  },
  protection: (state, owner, target) => {
    if (owner.seat !== target.seat || owner.flags.zombuulUsed) return null;
    if (abilityFails(state, owner.seat)) return { protects: false, kind: 'apparent-death', reason: `${owner.name} is the Zombuul but drunk or poisoned, so dies for real.` };
    return { protects: true, kind: 'apparent-death', reason: `${owner.name} is the Zombuul: the first death is only apparent. Show them as dead, but they live.` };
  },
};
