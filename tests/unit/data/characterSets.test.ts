import { beforeEach, describe, expect, it } from 'vitest';
import { chooseSetForGame, createCharacterSet, duplicateCharacterSet, updateCharacterSet } from '../../../src/data/characterSets';
import { useDatabaseForTests } from '../../../src/data/database';
import { newGame, startGameNight, updateGame } from '../../../src/data/gameNights';
import { appendEvents } from '../../../src/data/gameSession';
import { saveSeats } from '../../../src/data/seatWrites';
import { repositories } from '../../../src/data/repositories';
import { applyPickChange, charactersFromSet, withChosenCharacters, withDetail } from '../../../src/rules/setup/setCharacters';

let counter = 0;
beforeEach(() => {
  counter += 1;
  useDatabaseForTests(`test-sets-${counter}-${Date.now()}`);
});

const fortuneTellerGame = [{ characterId: 'imp', bluffs: ['mayor', 'soldier', 'virgin'] }, { characterId: 'fortuneteller' }, { characterId: 'drunk', believes: 'chef' }];

describe('set character helpers', () => {
  it('keeps details for characters still chosen', () => {
    const next = withChosenCharacters(fortuneTellerGame, ['imp', 'empath']);
    expect(next).toEqual([{ characterId: 'imp', bluffs: ['mayor', 'soldier', 'virgin'] }, { characterId: 'empath' }]);
  });

  it('counts two quick picks made before the screen caught up', () => {
    const afterFirstClick = [{ characterId: 'imp' }];
    expect(applyPickChange(afterFirstClick, [], ['chef']).map((character) => character.characterId)).toEqual(['imp', 'chef']);
    expect(applyPickChange(afterFirstClick, ['imp'], []).map((character) => character.characterId)).toEqual([]);
  });

  it('keeps the Demon bluffs as the setup bluffs', () => {
    const changed = withDetail(fortuneTellerGame, 'imp', { bluffs: ['monk', 'chef', 'saint'] }, []);
    expect(changed.demonBluffs).toEqual(['monk', 'chef', 'saint']);
  });

  it('takes everything from the set but keeps answers that need real players', () => {
    const fromSet = [{ characterId: 'imp', bluffs: ['monk'] }, { characterId: 'fortuneteller' }, { characterId: 'drunk', believes: 'empath' }];
    const inGame = [{ characterId: 'imp', bluffs: ['mayor'] }, { characterId: 'fortuneteller', redHerringSeat: 2, redHerring: 'Cat' }, { characterId: 'drunk', believes: 'chef' }];
    expect(charactersFromSet(fromSet, inGame, 8)).toEqual([
      { characterId: 'imp', bluffs: ['monk'] },
      { characterId: 'fortuneteller', redHerringSeat: 2, redHerring: 'Cat' },
      { characterId: 'drunk', believes: 'empath' },
    ]);
  });
});

describe('character sets', () => {
  it('passes edits on to a game in setup, but not to one that has started', async () => {
    const set = await createCharacterSet('tb', 7);
    await updateCharacterSet(set.id, { characters: fortuneTellerGame, demonBluffs: ['mayor', 'soldier', 'virgin'] });
    const night = await startGameNight('2026-12-26');
    const waiting = await newGame(night.id);
    const playing = await newGame(night.id);
    const fresh = await repositories.characterSets.get(set.id);
    await chooseSetForGame(fresh!, waiting.id);
    await chooseSetForGame(fresh!, playing.id);
    expect((await repositories.games.get(waiting.id))?.playerCount).toBe(7);

    await updateGame(waiting.id, { characters: (await repositories.games.get(waiting.id))!.characters.map((character) => (character.characterId === 'fortuneteller' ? { ...character, redHerringSeat: 1 } : character)) });
    await appendEvents(playing.id, [{ type: 'phase', phase: { kind: 'night', number: 1 } }]);
    await updateCharacterSet(set.id, { characters: [...fortuneTellerGame, { characterId: 'baron' }] });

    const waitingAfter = await repositories.games.get(waiting.id);
    expect(waitingAfter?.characters.map((character) => character.characterId)).toContain('baron');
    expect(waitingAfter?.characters.find((character) => character.characterId === 'fortuneteller')?.redHerringSeat).toBe(1);
    expect((await repositories.games.get(playing.id))?.characters.map((character) => character.characterId)).not.toContain('baron');
    expect((await repositories.characterSets.get(set.id))?.playedCount).toBe(1);
  });

  it('duplicates a set as never played', async () => {
    const set = await createCharacterSet('snv', 9);
    await updateCharacterSet(set.id, { title: 'Clockwork', playedCount: 4, setupNumbers: { xaan: 2 } });
    const copy = await duplicateCharacterSet((await repositories.characterSets.get(set.id))!);
    expect(copy).toMatchObject({ title: 'Clockwork (copy)', playedCount: 0, setupNumbers: { xaan: 2 }, scriptId: 'snv', playerCount: 9 });
  });

  it('clears who drew what when the game switches set, and draws that no longer fit when the set changes', async () => {
    const first = await createCharacterSet('tb', 7);
    await updateCharacterSet(first.id, { characters: fortuneTellerGame });
    const second = await createCharacterSet('tb', 7);
    await updateCharacterSet(second.id, { characters: [{ characterId: 'imp' }, { characterId: 'chef' }] });
    const night = await startGameNight('2026-12-28');
    const game = await newGame(night.id);
    await chooseSetForGame((await repositories.characterSets.get(first.id))!, game.id);
    const draw = (characterId: string | null, believedId: string | null = null, isTraveller = false) => ({ playerId: null, characterId, believedId, isTraveller, travellerAlignment: null });
    await saveSeats(game.id, [
      { index: 0, name: 'Ann', ...draw('imp') },
      { index: 1, name: 'Ben', ...draw('drunk', 'chef') },
      { index: 2, name: 'Cat', ...draw('fortuneteller') },
      { index: 3, name: 'Dan', ...draw('thief', null, true) },
    ]);
    const drawn = async () => (await repositories.seats.where('gameId', game.id)).sort((one, two) => one.index - two.index).map((seat) => seat.characterId);

    await updateCharacterSet(first.id, { characters: [{ characterId: 'imp' }, { characterId: 'drunk', believes: 'empath' }, { characterId: 'fortuneteller' }] });
    expect(await drawn()).toEqual(['imp', null, 'fortuneteller', 'thief']);

    await chooseSetForGame((await repositories.characterSets.get(second.id))!, game.id);
    expect(await drawn()).toEqual([null, null, null, 'thief']);
  });
});
