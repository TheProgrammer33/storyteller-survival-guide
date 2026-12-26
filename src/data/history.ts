// Loads recorded games for the Past games tab: each game's final state, built by replaying its events.
import { buildState } from '../rules/state/buildState';
import type { GameEntry } from '../rules/stats';
import { editionLabels } from '../official/editions';
import { engineEvents, loadGame, setupFromBundle, type GameBundle } from './gameSession';
import { repositories } from './repositories';

export interface HistoryGame extends GameEntry {
  bundle: GameBundle;
}

/** Every game that has started, newest first. */
export async function loadHistory(): Promise<HistoryGame[]> {
  const games = (await repositories.games.list()).filter((game) => game.status !== 'setup');
  const entries: HistoryGame[] = [];
  for (const game of games) {
    const bundle = await loadGame(game.id);
    if (!bundle) continue;
    const final = buildState(setupFromBundle(bundle), engineEvents(bundle.events));
    entries.push({
      gameId: game.id,
      scriptId: game.scriptId,
      scriptName: bundle.script?.name ?? editionLabels[game.scriptId] ?? game.scriptId,
      when: game.endedAt ?? game.startedAt ?? game.updatedAt,
      winner: game.result?.winner ?? final.ended?.winner ?? null,
      final,
      names: Object.fromEntries(bundle.seats.map((seat) => [seat.index, seat.name])),
      bundle,
    });
  }
  return entries.sort((first, second) => second.when.localeCompare(first.when));
}
