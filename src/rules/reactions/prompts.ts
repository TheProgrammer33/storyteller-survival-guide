// Gathers every pending prompt: character reactions after deaths and possible wins.
import { allModules } from '../characters/registry';
import type { Prompt } from '../characters/types';
import type { GameState } from '../types';
import { victoryPrompts } from '../victory';

/** Prompts the owner still has to look at, newest last. */
export function pendingPrompts(state: GameState): Prompt[] {
  if (state.ended) return [];
  const prompts: Prompt[] = [];
  for (const module of allModules()) {
    if (!module.reactions) continue;
    for (const owner of state.players.filter((player) => player.characterId === module.id)) {
      prompts.push(...module.reactions(state, owner));
    }
  }
  prompts.push(...victoryPrompts(state));
  return prompts.filter((prompt) => !state.acknowledged.includes(prompt.key));
}
