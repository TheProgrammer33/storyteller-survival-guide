// Whether a player would die from a cause, with every protector in play explained (spec section 11).
import { roleName } from '../../official/roles';
import { allModules } from '../characters/registry';
import type { ProtectionCheck } from '../characters/types';
import type { DeathCause, GameState } from '../types';
import { activeEffects } from './effects';
import { playerAt, registersDead } from './players';

export interface DeathCheck {
  dies: boolean;
  /** Protections that stop the death. */
  protectedBy: ProtectionCheck[];
  /** Protectors in play that do not cover this player, and why. */
  notProtectedBy: ProtectionCheck[];
  /** Places where the rules give the Storyteller a choice. */
  storytellerChoices: ProtectionCheck[];
  reasons: string[];
}

const effectKindForCause: Record<string, ProtectionCheck['kind'][]> = {
  demon: ['cannot-die', 'safe-from-demon'],
  execution: ['cannot-die', 'survives-execution'],
};

function effectProtections(state: GameState, seat: number, cause: DeathCause): ProtectionCheck[] {
  const covering = effectKindForCause[cause] ?? ['cannot-die'];
  return activeEffects(state)
    .filter((effect) => effect.target === seat && (covering as string[]).includes(effect.kind))
    .map((effect) => ({
      protects: true,
      kind: effect.kind as ProtectionCheck['kind'],
      reason: `${effect.label}${effect.source ? ` (${roleName(effect.source.characterId)})` : ''}.`,
    }));
}

/**
 * Checks a death. "Can't die", "safe from the Demon" and "executed but doesn't die" are separate kinds,
 * and only the right kinds stop each cause. `ignoresProtection` is the Assassin.
 */
export function checkDeath(state: GameState, seat: number, cause: DeathCause, ignoresProtection = false): DeathCheck {
  const target = playerAt(state, seat);
  const empty: DeathCheck = { dies: false, protectedBy: [], notProtectedBy: [], storytellerChoices: [], reasons: [] };
  if (!target) return empty;
  if (registersDead(target) && !target.apparentlyDead) {
    return { ...empty, reasons: [`${target.name} is already dead.`] };
  }
  if (ignoresProtection) {
    return { ...empty, dies: true, reasons: [`${target.name} dies even if something would protect them.`] };
  }
  const moduleChecks: ProtectionCheck[] = [];
  for (const module of allModules()) {
    if (!module.protection) continue;
    for (const owner of state.players.filter((player) => player.characterId === module.id)) {
      const check = module.protection(state, owner, target, cause);
      if (check) moduleChecks.push(check);
    }
  }
  const allChecks = [...effectProtections(state, seat, cause), ...moduleChecks];
  const protectedBy = allChecks.filter((check) => check.protects && check.kind !== 'storyteller-choice');
  const storytellerChoices = allChecks.filter((check) => check.kind === 'storyteller-choice');
  const notProtectedBy = allChecks.filter((check) => !check.protects && check.kind !== 'storyteller-choice');
  const dies = protectedBy.length === 0;
  const reasons = [
    ...protectedBy.map((check) => check.reason),
    ...notProtectedBy.map((check) => check.reason),
    ...storytellerChoices.map((check) => check.reason),
  ];
  if (dies && protectedBy.length === 0 && notProtectedBy.length === 0) reasons.unshift(`Nothing protects ${target.name}.`);
  return { dies, protectedBy, notProtectedBy, storytellerChoices, reasons };
}
