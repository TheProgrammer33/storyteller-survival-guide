// Juggler: on day 1, publicly guesses up to 5 players' characters; that night learns how many were correct.
import { roleName } from '../../../official/roles';
import { infoAnswer } from '../helpers';
import { nameAt, playerAt } from '../../status/players';
import type { CharacterModule } from '../types';
import type { GameState } from '../../types';

export interface JugglerGuess { seat: number; characterId: string }

/** The Juggler's guesses recorded on day 1. */
export function jugglerGuesses(state: GameState): JugglerGuess[] {
  const action = state.dayActions.find((entry) => entry.kind === 'juggler' && entry.day === 1);
  if (!action?.choice.text) return [];
  try {
    const parsed = JSON.parse(action.choice.text) as JugglerGuess[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const jugglerModule: CharacterModule = {
  id: 'juggler',
  dayAction: {
    label: 'Juggler guesses',
    input: { kind: 'players-and-character', count: 5, allowSelf: true, livingOnly: false, prompt: 'Add each guess: a player and a character (up to 5).' },
    describe: (state, _actor, choice) => {
      const guesses = choice.text ? (JSON.parse(choice.text) as JugglerGuess[]) : [];
      return { result: guesses.map((guess) => `${nameAt(state, guess.seat)}: ${roleName(guess.characterId)}`).join('; '), findings: [] };
    },
  },
  night: {
    wakeCheck: (context) => (context.night === 2 ? null : { wakes: false, reason: 'The Juggler only learns on the night after their first day.' }),
    instruction: () => 'Show how many of their day-1 guesses were correct.',
    input: () => ({ kind: 'number', prompt: 'Number shown' }),
    trueAnswer: (context) => {
      const guesses = jugglerGuesses(context.state);
      if (!guesses.length) return infoAnswer(context, '0 (no guesses recorded)');
      const correct = guesses.filter((guess) => playerAt(context.state, guess.seat)?.characterId === guess.characterId);
      return infoAnswer(context, `${correct.length}`, [`${guesses.length} guesses recorded on day 1.`, 'If they guessed while drunk or poisoned but are sober now, give true information.']);
    },
    showCards: (context) => (context.choice.number !== undefined ? [{ kind: 'number', value: context.choice.number }] : []),
  },
};
