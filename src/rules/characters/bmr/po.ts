// Po: each night after the first, may choose a player who dies; after choosing no one, chooses 3 next time.
import { lastChoiceBefore } from '../helpers';
import { demonKillBehaviour } from '../demonKill';
import type { CharacterModule, StepContext } from '../types';

function chargedUp(context: StepContext): boolean {
  if (!context.actor) return false;
  const previous = lastChoiceBefore(context.state, 'po', context.actor.seat, context.night);
  return previous !== undefined && (previous.record.choice.players ?? []).length === 0 && previous.record.result !== 'Did not wake';
}

const single = demonKillBehaviour('po', 1);
const triple = demonKillBehaviour('po', 3);

export const poModule: CharacterModule = {
  id: 'po',
  night: {
    ...single,
    instruction: (context) => (chargedUp(context) ? 'Their last choice was no one, so tonight they choose 3 players.' : ''),
    input: (context) =>
      chargedUp(context)
        ? { kind: 'players', count: 3, allowSelf: true, livingOnly: false, prompt: 'Their choice: click the 3 players they kill.' }
        : { kind: 'players', count: 1, minimum: 0, allowSelf: true, livingOnly: false, prompt: 'Their choice: click the player they kill, or leave it empty if they chose no one.' },
    findings: (context) => (chargedUp(context) ? triple.findings!(context) : single.findings!(context)),
    result: (context) => ((context.choice.players ?? []).length === 0 ? 'No one' : single.result!(context)),
  },
};
