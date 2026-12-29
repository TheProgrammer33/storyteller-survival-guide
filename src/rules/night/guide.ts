// Everything the Night page shows for one step: wake line, instruction, state, findings, input, true answer.
import { findRole, roleName } from '../../official/roles';
import { isBaseEdition } from '../../official/editions';
import type { EngineEvent } from '../events';
import { getModule } from '../characters/registry';
import { guessInput } from '../characters/generic';
import type { Finding, InfoAnswer, InputSpec, ShowCard, StepContext } from '../characters/types';
import { effectFrom, recordsForNight } from '../characters/helpers';
import { activeEffectsOn } from '../status/effects';
import { impairmentOf } from '../status/impairment';
import { playerAt } from '../status/players';
import type { Choice, GameState } from '../types';
import type { NightStep } from './nightStep';
import { buildStepContext } from './stepContext';
import { enteredIsFalse } from './falseInfo';
import { demonInfo, minionInfo } from '../characters/special/infoSteps';

export interface StepGuide {
  wakeLine: string;
  /** The site's extra line for tonight's situation, shown under the official reminder. Empty when there is none. */
  instruction: string;
  stateLines: string[];
  findings: Finding[];
  input: InputSpec | null;
  info: InfoAnswer | null;
  showCards: ShowCard[];
  resolveEvents: EngineEvent[];
  result: string;
  helpLevel: 'full' | 'generic' | 'storyteller';
}

function stateLines(context: StepContext): string[] {
  const actor = context.actor;
  if (!actor) return [];
  const lines: string[] = [];
  const impairment = impairmentOf(context.state, actor.seat);
  if (impairment.notRealCharacter) lines.push(`${impairment.notRealCharacter}. Their ability does nothing.`);
  for (const reason of impairment.poisoned) lines.push(`Poisoned: ${reason}.`);
  for (const reason of impairment.drunk) lines.push(`Drunk: ${reason}.`);
  if (actor.abilityUsed) lines.push('Their once-per-game ability is already used.');
  for (const effect of activeEffectsOn(context.state, actor.seat)) {
    if (effect.kind === 'cannot-die' || effect.kind === 'safe-from-demon') lines.push(`Protected: ${effect.label}.`);
  }
  return lines;
}

/** The Goon rule: the first player to choose the Goon each night is drunk until dusk, and the Goon turns their alignment. */
function goonConsequences(context: StepContext): { events: EngineEvent[]; findings: Finding[] } {
  const actor = context.actor;
  const chosen = context.choice.players ?? [];
  if (!actor || !context.step.actingAs) return { events: [], findings: [] };
  const goon = chosen.map((seat) => playerAt(context.state, seat)).find((player) => player?.characterId === 'goon' && player.alive);
  if (!goon || goon.seat === actor.seat) return { events: [], findings: [] };
  const earlierChooser = recordsForNight(context.state, context.night).some(
    (record) => record.stepKey !== context.step.key && record.status === 'done' && (record.choice.players ?? []).includes(goon.seat),
  );
  if (earlierChooser) {
    return { events: [], findings: [{ key: 'goon', headline: `${goon.name} is the Goon, but someone already chose them tonight.`, reasons: ['Only the first player to choose the Goon each night becomes drunk.'], actions: [], tone: 'info' }] };
  }
  const events: EngineEvent[] = [
    { type: 'effect', effect: effectFrom({ ...context, step: { ...context.step, actingAs: 'goon' }, actor: goon }, 'drunk', actor.seat, 'Drunk until dusk', { pausesWhileSourceImpaired: false, endsOnSourceDeath: false }) },
  ];
  if (goon.alignment !== actor.alignment) events.push({ type: 'alignment', seat: goon.seat, alignment: actor.alignment });
  return {
    events,
    findings: [{
      key: 'goon',
      headline: `${goon.name} is the Goon: ${actor.name} becomes drunk until dusk${goon.alignment !== actor.alignment ? ` and ${goon.name} turns ${actor.alignment}` : ''}.`,
      reasons: ['The first player to choose the Goon each night is drunk until dusk, and the Goon takes their alignment.', `${actor.name}'s ability does nothing tonight.`],
      actions: [],
      tone: 'warning',
    }],
  };
}

function helpLevel(step: NightStep): StepGuide['helpLevel'] {
  if (!step.actingAs) return 'storyteller';
  const role = findRole(step.actingAs);
  return role && isBaseEdition(role.edition) && getModule(step.actingAs)?.night ? 'full' : 'generic';
}

function wakeLine(step: NightStep): string {
  if (!step.playerName) return step.wakes ? 'Wake the players named below.' : '';
  if (step.greyedReason) return step.greyedReason;
  return step.wakes ? `Wake ${step.playerName}.` : `Do not wake ${step.playerName}.`;
}

/** Builds the guide for a step, given the owner's draft choice (spec section 8: a step card). */
export function guideStep(state: GameState, step: NightStep, draft: Choice = {}): StepGuide {
  const context = buildStepContext(state, step, draft);
  const behaviour = step.entryId === 'minioninfo' ? minionInfo : step.entryId === 'demoninfo' ? demonInfo
    : step.actingAs ? getModule(step.actingAs)?.night : getModule(step.entryId)?.night;
  const goon = goonConsequences(context);
  const instruction = behaviour?.instruction?.(context) ?? '';
  const input = behaviour?.input ? behaviour.input(context) : step.seat !== null ? guessInput(context) : null;
  const findings = [...(behaviour?.findings?.(context) ?? []), ...goon.findings];
  const answer = behaviour?.trueAnswer?.(context) ?? null;
  const info = answer ? { ...answer, enteredIsFalse: enteredIsFalse(answer, input, draft) } : null;
  const moduleEvents = context.impaired ? [] : (behaviour?.resolve?.(context) ?? []);
  const result = behaviour?.result?.(context) ?? defaultResult(context);
  return {
    wakeLine: wakeLine(step),
    instruction,
    stateLines: stateLines(context),
    findings,
    input,
    info,
    showCards: behaviour?.showCards?.(context) ?? [],
    resolveEvents: [...moduleEvents, ...goon.events],
    result,
    helpLevel: helpLevel(step),
  };
}

function defaultResult(context: StepContext): string {
  const parts: string[] = [];
  const names = (context.choice.players ?? []).map((seat) => playerAt(context.state, seat)?.name ?? '?');
  if (names.length) parts.push(names.join(' and '));
  if (context.choice.characterId) parts.push(roleName(context.choice.characterId));
  if (context.choice.number !== undefined && context.step.actingAs !== 'innkeeper' && context.step.actingAs !== 'sailor') parts.push(String(context.choice.number));
  if (context.choice.yesNo !== undefined) parts.push(context.choice.yesNo ? 'Yes' : 'No');
  if (context.choice.text) parts.push(context.choice.text);
  return parts.join(', ');
}
