// Pukka: each night, poisons a player; the previously poisoned player dies, then becomes healthy.
import { exorcistChose } from '../exorcism';
import { chosenNames, effectFrom, killFinding, lastChoiceBefore } from '../helpers';
import { nameAt, playerAt } from '../../status/players';
import type { CharacterModule, Finding, StepContext } from '../types';

function previousVictim(context: StepContext): { seat: number; effectId: string } | null {
  if (!context.actor) return null;
  const previous = lastChoiceBefore(context.state, 'pukka', context.actor.seat, context.night);
  const seat = previous?.record.choice.players?.[0];
  if (!previous || seat === undefined) return null;
  const effectId = `n${previous.night}:pukka:${context.actor.seat}:poisoned:${seat}`;
  const stillPoisoned = context.state.effects.some((effect) => effect.id === effectId);
  return stillPoisoned ? { seat, effectId } : null;
}

function victimFinding(context: StepContext): Finding[] {
  const victim = previousVictim(context);
  if (!victim) return [];
  const victimPlayer = playerAt(context.state, victim.seat);
  if (!victimPlayer?.alive) return [];
  if (context.impaired) {
    return [{
      key: 'pukka:victim',
      headline: `${victimPlayer.name} does not die tonight.`,
      reasons: ['The Pukka is drunk or poisoned. When it sobers up, the poison resumes and kills them at night.'],
      actions: [],
      tone: 'info',
    }];
  }
  const finding = killFinding(context.state, victim.seat, 'demon', 'pukka', "Last night's target, ", { key: 'pukka:victim', afterName: ',' });
  const endPoison = { type: 'effect-end' as const, effectId: victim.effectId };
  return [{ ...finding, actions: finding.actions.map((action) => ({ ...action, events: [...action.events, endPoison] })) }];
}

export const pukkaModule: CharacterModule = {
  id: 'pukka',
  night: {
    wakeCheck: (context) => {
      if (!context.actor) return null;
      if (!context.actor.alive) return { wakes: false, reason: `${context.actor.name} is dead.` };
      const exorcist = exorcistChose(context.state, context.actor.seat, context.night);
      if (exorcist) {
        return { wakes: false, reason: `The Exorcist (${exorcist}) chose ${context.actor.name}: do not wake them. Last night's target still dies.` };
      }
      return null;
    },
    instruction: (context) => (context.step.wakes ? `Select the player ${context.actor?.name ?? 'they'} poisons.` : 'Do not wake the Pukka tonight.'),
    input: (context) => (context.step.wakes
      ? { kind: 'players', count: 1, allowSelf: true, livingOnly: false, prompt: 'Select the player they poison.' }
      : null),
    findings: (context) => {
      const findings = victimFinding(context);
      const victim = previousVictim(context);
      if (!victim && context.night > 1 && context.actor) {
        const previous = lastChoiceBefore(context.state, 'pukka', context.actor.seat, context.night);
        const seat = previous?.record.choice.players?.[0];
        if (seat !== undefined) {
          findings.push({ key: 'pukka:none', headline: `${nameAt(context.state, seat)} does not die tonight.`, reasons: ['That attack did not poison them (the Pukka was drunk or poisoned, or the poison was removed).'], actions: [], tone: 'info' });
        }
      }
      return findings;
    },
    resolve: (context) => {
      const target = context.choice.players?.[0];
      if (target === undefined || !context.step.wakes) return [];
      return [{ type: 'effect', effect: effectFrom(context, 'poisoned', target, 'Poisoned by the Pukka', { endsAt: null }) }];
    },
    result: (context) => chosenNames(context.state, context.choice.players),
  },
};
