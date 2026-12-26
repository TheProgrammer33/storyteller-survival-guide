// Builds tonight's list from the official night order for the characters in play (spec section 8).
import { findRole, roleName } from '../../official/roles';
import { isSpecialNightEntry, nightPosition } from '../../official/nightOrder';
import type { DeathCause, GameState, PlayerState } from '../types';
import type { NightStep } from './nightStep';
import { getModule } from '../characters/registry';
import { buildStepContext } from './stepContext';
import { registersDead } from '../status/players';
import { checkDeath } from '../status/protection';

const specialTitles: Record<string, string> = {
  dusk: 'Dusk',
  minioninfo: 'Minion information',
  demoninfo: 'Demon information',
  dawn: 'Dawn',
};

const specialReminders: Record<string, string> = {
  dusk: 'Check that all eyes are closed. Some Travellers and Fabled act now.',
  minioninfo: 'If there are 7 or more players, wake all Minions: show the *THIS IS THE DEMON* token and point to the Demon.',
  demoninfo:
    'If there are 7 or more players, wake the Demon: show the *THESE ARE YOUR MINIONS* token and point to each Minion. ' +
    'Show *THESE CHARACTERS ARE NOT IN PLAY* and three good character tokens.',
  dawn: 'Wait a few seconds. Call for eyes open.',
};

/** Character ids a player wakes for tonight: their believed character, their real one, and any gained ability. */
function entriesForPlayer(player: PlayerState): string[] {
  const real = player.characterId;
  if (!real) return [];
  if (real === 'lunatic') return ['lunatic'];
  const entries = player.believedId && player.believedId !== real ? [player.believedId, real] : [real];
  const gained = player.flags.gainedAbility;
  if (typeof gained === 'string' && !entries.includes(gained)) entries.push(gained);
  return entries;
}

function reminderFor(characterId: string, isFirstNight: boolean): string {
  const role = findRole(characterId);
  return (isFirstNight ? role?.firstNightReminder : role?.otherNightReminder) ?? '';
}

function playerStep(player: PlayerState, entryId: string, night: number, isFirstNight: boolean): NightStep {
  return {
    key: `n${night}:${entryId}:${player.seat}`,
    entryId,
    actingAs: entryId,
    seat: player.seat,
    realCharacterId: player.characterId,
    title: roleName(entryId),
    playerName: player.name,
    wakes: true,
    greyedReason: null,
    reminder: reminderFor(entryId, isFirstNight),
    isExtra: false,
  };
}

function nonPlayerStep(entryId: string, night: number, isFirstNight: boolean): NightStep {
  const special = isSpecialNightEntry(entryId);
  return {
    key: `n${night}:${entryId}`,
    entryId,
    actingAs: special ? null : entryId,
    seat: null,
    realCharacterId: null,
    title: special ? (specialTitles[entryId] ?? entryId) : roleName(entryId),
    playerName: null,
    wakes: !special || entryId === 'minioninfo' || entryId === 'demoninfo',
    greyedReason: null,
    reminder: special ? (specialReminders[entryId] ?? '') : reminderFor(entryId, isFirstNight),
    isExtra: false,
  };
}

/** Applies the default and module wake rules: dead players are greyed out with the reason. */
function applyWakeRules(state: GameState, step: NightStep): NightStep {
  const module = step.actingAs ? getModule(step.actingAs) : undefined;
  const context = buildStepContext(state, step, {});
  const moduleCheck = module?.night?.wakeCheck?.(context) ?? null;
  const player = step.seat === null ? undefined : state.players.find((candidate) => candidate.seat === step.seat);
  if (moduleCheck) {
    return { ...step, wakes: moduleCheck.wakes, greyedReason: moduleCheck.wakes ? null : moduleCheck.reason || null };
  }
  if (player && registersDead(player)) return { ...step, wakes: false, greyedReason: `${player.name} is dead.` };
  const role = step.actingAs ? findRole(step.actingAs) : undefined;
  if (player?.abilityUsed && role?.ability.toLowerCase().startsWith('once per game')) {
    return { ...step, wakes: false, greyedReason: `${player.name} has already used this ability.` };
  }
  return step;
}

function applyAddedAndMoved(state: GameState, steps: NightStep[], night: number): NightStep[] {
  let ordered = [...steps];
  for (const added of state.addedSteps.filter((entry) => entry.night === night)) {
    const extra: NightStep = {
      key: added.stepKey, entryId: 'extra', actingAs: null, seat: null, realCharacterId: null, title: added.label,
      playerName: null, wakes: false, greyedReason: null, reminder: '', isExtra: true,
    };
    const afterIndex = added.afterKey ? ordered.findIndex((step) => step.key === added.afterKey) : -1;
    ordered.splice(afterIndex + 1, 0, extra);
  }
  for (const [stepKey, afterKey] of Object.entries(state.movedSteps)) {
    const moving = ordered.find((step) => step.key === stepKey);
    if (!moving) continue;
    ordered = ordered.filter((step) => step.key !== stepKey);
    const afterIndex = afterKey ? ordered.findIndex((step) => step.key === afterKey) : -1;
    ordered.splice(afterIndex + 1, 0, moving);
  }
  return ordered;
}

/** Tonight's steps in official order, with wake rules and the owner's added or moved steps applied. */
export function buildNightSteps(state: GameState, night = state.phase.number): NightStep[] {
  const isFirstNight = night === 1;
  const candidates: NightStep[] = [];
  for (const player of state.players) {
    for (const entryId of entriesForPlayer(player)) {
      if (nightPosition(entryId, isFirstNight) >= 0) candidates.push(playerStep(player, entryId, night, isFirstNight));
    }
  }
  for (const fabledId of state.fabled) {
    if (nightPosition(fabledId, isFirstNight) >= 0) candidates.push(nonPlayerStep(fabledId, night, isFirstNight));
  }
  const seatedCount = state.players.filter((player) => !player.isTraveller).length;
  const specials = isFirstNight && seatedCount >= 7 ? ['dusk', 'minioninfo', 'demoninfo', 'dawn'] : ['dusk', 'dawn'];
  for (const special of specials) candidates.push(nonPlayerStep(special, night, isFirstNight));
  const sorted = candidates.sort(
    (first, second) =>
      nightPosition(first.entryId, isFirstNight) - nightPosition(second.entryId, isFirstNight) ||
      (first.seat ?? 0) - (second.seat ?? 0),
  );
  return applyKillsEarlierTonight(state, applyAddedAndMoved(state, sorted.map((step) => applyWakeRules(state, step)), night));
}

/**
 * Night order decides who is still alive for a step. A kill chosen at an earlier step tonight is only confirmed at
 * Dawn, but a player it would kill does not wake for later steps (greyed, with the reason), and a character that
 * wakes because it died (Ravenkeeper, Sage) does wake. The owner can still decide otherwise at Dawn.
 */
function applyKillsEarlierTonight(state: GameState, steps: NightStep[]): NightStep[] {
  const dying = new Map<number, { source: string; cause: DeathCause }>();
  return steps.map((step) => {
    let result = step;
    const kill = step.seat === null ? undefined : dying.get(step.seat);
    if (kill && step.seat !== null) {
      const player = state.players.find((candidate) => candidate.seat === step.seat);
      const wakesWhenKilled = step.actingAs ? getModule(step.actingAs)?.night?.wakesWhenKilled : undefined;
      if (wakesWhenKilled === 'any' || wakesWhenKilled?.includes(kill.cause)) {
        result = { ...step, wakes: true, greyedReason: null };
      } else if (step.wakes && player && !registersDead(player)) {
        result = {
          ...step,
          wakes: false,
          greyedReason: `${player.name} was chosen by the ${roleName(kill.source)} earlier tonight, so they die before this step unless you decide otherwise at Dawn.`,
        };
      }
    }
    const record = state.steps[step.key];
    const behaviour = step.actingAs ? getModule(step.actingAs)?.night : undefined;
    if (record?.status === 'done' && behaviour?.pendingKills) {
      const context = buildStepContext(state, step, record.choice);
      for (const pending of behaviour.pendingKills(context)) {
        if (checkDeath(state, pending.seat, pending.cause, pending.ignoresProtection).dies) dying.set(pending.seat, { source: pending.sourceCharacterId, cause: pending.cause });
      }
    }
    return result;
  });
}
