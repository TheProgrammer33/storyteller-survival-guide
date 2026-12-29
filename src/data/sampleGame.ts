// A practice game with made-up names: the spec's worked example (Bad Moon Rising, 9 players).
// Lets the owner try the Night and Day pages before a real game. Also used by the screen tests.
import { todayDate } from '../utils/time';
import { repositories } from './repositories';
import { ensureOfficialScripts } from './officialScripts';
import { setCurrentGame } from './gameSession';
import { saveSeats } from './seatWrites';
import { writeSetting } from './settingsStore';

export const sampleSeats = [
  { name: 'Ash', characterId: 'moonchild' },
  { name: 'Bea', characterId: 'innkeeper' },
  { name: 'Cal', characterId: 'devilsadvocate' },
  { name: 'Dot', characterId: 'grandmother' },
  { name: 'Eli', characterId: 'exorcist' },
  { name: 'Fay', characterId: 'gossip' },
  { name: 'Gus', characterId: 'goon' },
  { name: 'Ivy', characterId: 'tealady' },
  { name: 'Jon', characterId: 'pukka' },
];

/** Creates a practice night and game, seated and ready for night 1. Returns the game id. */
export async function createPracticeGame(): Promise<string> {
  await ensureOfficialScripts();
  const night = await repositories.gameNights.create({
    date: todayDate(), announcements: 'Practice game with made-up names.', themeTextId: null, checklist: [], imported: false, needsReview: [],
  });
  await writeSetting('currentNightId', night.id);
  const game = await repositories.games.create({
    nightId: night.id,
    number: 1,
    scriptId: 'bmr',
    playerCount: sampleSeats.length,
    characters: [
      ...sampleSeats.map((seat) => (seat.characterId === 'pukka' ? { characterId: 'pukka', bluffs: ['sailor', 'chambermaid', 'fool'] } : seat.characterId === 'grandmother' ? { characterId: 'grandmother', grandchildSeat: 1, grandchild: 'Bea' } : { characterId: seat.characterId })),
    ],
    demonBluffs: ['sailor', 'chambermaid', 'fool'],
    fabled: [],
    travellers: [],
    setupNumbers: {},
    status: 'setup',
    result: null,
    imported: false,
    startedAt: null,
    endedAt: null,
    needsReview: [],
  });
  await saveSeats(game.id, sampleSeats.map((seat, index) => ({
    index, playerId: null, name: seat.name, characterId: seat.characterId, believedId: null, isTraveller: false, travellerAlignment: null,
  })));
  await setCurrentGame(game.id);
  return game.id;
}
