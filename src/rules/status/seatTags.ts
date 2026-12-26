// Short tags shown under each seat in the player circle: Poisoned, Drunk, Safe, Dead and the owner's own tags.
import { getModule } from '../characters/registry';
import type { GameState, PlayerState } from '../types';
import { activeEffects } from './effects';

export interface SeatView {
  seat: number;
  name: string;
  characterId: string | null;
  believedId: string | null;
  alignment: PlayerState['alignment'];
  dead: boolean;
  ghostVoteAvailable: boolean;
  isTraveller: boolean;
  /** One combined line, such as "Safe, drunk". */
  tagLine: string;
  tags: string[];
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The status words for one seat, most important first. */
export function seatTags(state: GameState, player: PlayerState): string[] {
  const effects = activeEffects(state).filter((effect) => effect.target === player.seat);
  const words: string[] = [];
  const add = (word: string) => {
    if (!words.includes(word)) words.push(word);
  };
  if (effects.some((effect) => effect.kind === 'safe-from-demon' || effect.kind === 'cannot-die')) add('safe');
  if (effects.some((effect) => effect.kind === 'survives-execution')) add('survives execution');
  if (effects.some((effect) => effect.kind === 'poisoned')) add('poisoned');
  if (effects.some((effect) => effect.kind === 'drunk')) add('drunk');
  if (player.characterId === 'drunk') add('the Drunk');
  if (effects.some((effect) => effect.kind === 'mad')) add('mad');
  if (effects.some((effect) => effect.kind === 'cursed')) add('cursed');
  if (effects.some((effect) => effect.kind === 'penalty')) add('penalty');
  for (const effect of effects.filter((candidate) => candidate.kind === 'marker')) add(effect.label.toLowerCase());
  if (player.abilityUsed) add('used');
  const module = player.characterId ? getModule(player.characterId) : undefined;
  for (const note of module?.statusNotes?.(state, player) ?? []) add(note.toLowerCase());
  for (const tag of player.tags) add(tag.toLowerCase());
  if (player.apparentlyDead) add('seems dead');
  return words;
}

export function seatViews(state: GameState): SeatView[] {
  return state.players.map((player) => {
    const tags = seatTags(state, player);
    return {
      seat: player.seat,
      name: player.name,
      characterId: player.characterId,
      believedId: player.believedId,
      alignment: player.alignment,
      dead: !player.alive,
      ghostVoteAvailable: !player.alive && !player.ghostVoteUsed,
      isTraveller: player.isTraveller,
      tags,
      tagLine: tags.length ? capitalise(tags.join(', ')) : '',
    };
  });
}
