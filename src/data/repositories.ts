// One repository per record type. Components import these, never the database.
import { createRepository } from './repository';
import { gameEventSchema, gameNightSchema, gameSchema, playerSchema, seatSchema } from './schemas/game';
import { noteSchema } from './schemas/notes';
import {
  characterNoteSchema, characterSetSchema, checklistSchema, deathStorySchema, houseCharacterSchema, readAloudSchema,
  scriptSchema,
} from './schemas/content';
import { quizFlagSchema, quizProgressSchema } from './schemas/quiz';
import { audioTrackSchema, settingSchema } from './schemas/settings';

export const repositories = {
  gameNights: createRepository('gameNights', gameNightSchema),
  games: createRepository('games', gameSchema),
  gameEvents: createRepository('gameEvents', gameEventSchema),
  players: createRepository('players', playerSchema),
  seats: createRepository('seats', seatSchema),
  notes: createRepository('notes', noteSchema),
  scripts: createRepository('scripts', scriptSchema),
  characterSets: createRepository('characterSets', characterSetSchema),
  houseCharacters: createRepository('houseCharacters', houseCharacterSchema),
  characterNotes: createRepository('characterNotes', characterNoteSchema),
  readAloud: createRepository('readAloud', readAloudSchema),
  deathStories: createRepository('deathStories', deathStorySchema),
  checklists: createRepository('checklists', checklistSchema),
  quizProgress: createRepository('quizProgress', quizProgressSchema),
  quizFlags: createRepository('quizFlags', quizFlagSchema),
  audioTracks: createRepository('audioTracks', audioTrackSchema),
  settings: createRepository('settings', settingSchema),
};

export type Repositories = typeof repositories;
