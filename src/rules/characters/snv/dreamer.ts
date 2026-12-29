// Dreamer: each night, chooses a player (not themself or a Traveller) and learns 1 good and 1 evil character, 1 correct.
import { roleName } from '../../../official/roles';
import { playerAt, teamOf } from '../../status/players';
import { infoAnswer } from '../helpers';
import type { CharacterModule } from '../types';

/** Neither shown character is the player's real one: false. Unknown until both are entered. */
function shownIsFalse(shownIds: readonly string[] | undefined, realId: string): boolean | null {
  const shown = (shownIds ?? []).filter(Boolean);
  return shown.length < 2 ? null : !shown.includes(realId);
}

export const dreamerModule: CharacterModule = {
  id: 'dreamer',
  night: {
    input: () => ({
      kind: 'players', count: 1, allowSelf: false, livingOnly: false, prompt: 'Their choice: click the player they point to.',
      shownCharacters: [{ label: 'Good character you show', teams: ['townsfolk', 'outsider'] }, { label: 'Evil character you show', teams: ['minion', 'demon'] }],
    }),
    trueAnswer: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      if (!target?.characterId) return null;
      const team = teamOf(target);
      const falseSide = team === 'townsfolk' || team === 'outsider' ? 'any Minion or Demon' : 'any Townsfolk or Outsider';
      const answer = infoAnswer(context, `${roleName(target.characterId)}, plus ${falseSide}`, [`${target.name} is really the ${roleName(target.characterId)}.`]);
      return { ...answer, enteredIsFalse: shownIsFalse(context.choice.characterIds, target.characterId) };
    },
    showCards: (context) => {
      const shown = (context.choice.characterIds ?? []).filter(Boolean);
      return shown.length ? [{ kind: 'one-of', characterIds: shown }] : [];
    },
    result: (context) => {
      const target = playerAt(context.state, context.choice.players?.[0] ?? -1);
      const shown = (context.choice.characterIds ?? []).filter(Boolean).map(roleName);
      return target ? `Chose ${target.name}${shown.length ? `; shown ${shown.join(' and ')}` : ''}` : '';
    },
  },
};
