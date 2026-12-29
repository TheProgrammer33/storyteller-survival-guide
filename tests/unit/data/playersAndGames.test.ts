import { beforeEach, describe, expect, it } from 'vitest';
import { useDatabaseForTests } from '../../../src/data/database';
import { canRemoveGame, gamesOfNight, newGame, previousGame, removeGame, startGameNight } from '../../../src/data/gameNights';
import { appendEvents } from '../../../src/data/gameSession';
import { isNameSeated, playerForName, removePlayerFromList, suggestedNames } from '../../../src/data/players';
import { repositories } from '../../../src/data/repositories';
import { readSetting } from '../../../src/data/settingsStore';

let counter = 0;
beforeEach(() => {
  counter += 1;
  useDatabaseForTests(`test-players-${counter}-${Date.now()}`);
});

describe('the player name list', () => {
  it('is alphabetical and leaves out anyone already seated', async () => {
    for (const name of ['Zoe', 'adam', 'Mia', 'Ben']) await playerForName(name);
    const players = await repositories.players.list();
    expect(suggestedNames(players, ['mia'])).toEqual(['adam', 'Ben', 'Zoe']);
  });

  it('spots a name already in the game, whatever the case', () => {
    expect(isNameSeated(' sam ', ['Sam', 'Jo'])).toBe(true);
    expect(isNameSeated('Sam B', ['Sam', 'Jo'])).toBe(false);
  });

  it('takes a name off the list and brings the same player back when typed again', async () => {
    const first = await playerForName('Ann');
    await removePlayerFromList('ann');
    expect(await repositories.players.list()).toEqual([]);
    const again = await playerForName('Ann');
    expect(again.id).toBe(first.id);
    expect((await repositories.players.list()).map((player) => player.name)).toEqual(['Ann']);
  });
});

describe('removing a game', () => {
  it('renumbers the games after it and picks the game before', async () => {
    const night = await startGameNight('2026-12-26');
    await newGame(night.id);
    const second = await newGame(night.id);
    await newGame(night.id);
    await removeGame(second);
    expect((await gamesOfNight(night.id)).map((game) => game.number)).toEqual([1, 2]);
    expect(await readSetting('currentGameId')).toBe((await gamesOfNight(night.id))[0]?.id);
  });

  it('keeps a game that has started', async () => {
    const night = await startGameNight('2026-12-26');
    const game = await newGame(night.id);
    await appendEvents(game.id, [{ type: 'phase', phase: { kind: 'night', number: 1 } }]);
    const started = await repositories.games.get(game.id);
    expect(started && canRemoveGame(started)).toBe(false);
    if (started) await removeGame(started);
    expect(await gamesOfNight(night.id)).toHaveLength(1);
  });

  it('copies seats only from the game just before', async () => {
    const night = await startGameNight('2026-12-26');
    const first = await newGame(night.id);
    const second = await newGame(night.id);
    const third = await newGame(night.id);
    const games = await gamesOfNight(night.id);
    expect(previousGame(first, games)).toBeUndefined();
    expect(previousGame(second, games)?.id).toBe(first.id);
    expect(previousGame(third, games)?.id).toBe(second.id);
  });
});
