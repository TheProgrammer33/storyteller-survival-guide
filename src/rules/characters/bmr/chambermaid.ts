// Chambermaid: each night, chooses 2 alive players (not themself) and learns how many woke tonight due to their own ability.
import { findRole } from '../../../official/roles';
import { recordsForNight, infoAnswer } from '../helpers';
import { nameAt, playerAt } from '../../status/players';
import type { CharacterModule } from '../types';
import type { GameState } from '../../types';

/** True if the player woke tonight for their own character's ability (spec section 11). */
export function wokeForOwnAbility(state: GameState, seat: number, night: number): boolean {
  const player = playerAt(state, seat);
  return recordsForNight(state, night).some((record) => {
    const [, entryId, recordSeat] = record.stepKey.split(':');
    if (Number(recordSeat) !== seat || record.status !== 'done' || !entryId) return false;
    const ownCharacter = entryId === player?.characterId || entryId === player?.believedId || entryId === player?.flags.gainedAbility;
    return ownCharacter && Boolean(findRole(entryId)) && !record.result.startsWith('Did not wake');
  });
}

export const chambermaidModule: CharacterModule = {
  id: 'chambermaid',
  night: {
    instruction: () => 'Select the 2 alive players they choose (not themself), then show a number.',
    input: () => ({ kind: 'players', count: 2, allowSelf: false, livingOnly: true, prompt: 'Select the 2 players they choose.' }),
    trueAnswer: (context) => {
      const chosen = context.choice.players ?? [];
      if (chosen.length < 2) return null;
      const woke = chosen.filter((seat) => wokeForOwnAbility(context.state, seat, context.night));
      return infoAnswer(context, `${woke.length}`, [
        woke.length ? `Woke tonight for their own ability: ${woke.map((seat) => nameAt(context.state, seat)).join(', ')}.` : 'Neither has woken tonight for their own ability so far.',
        'Waking to learn Minion or Demon info, or because of another character, does not count. Drunk and poisoned players who woke still count.',
      ]);
    },
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
