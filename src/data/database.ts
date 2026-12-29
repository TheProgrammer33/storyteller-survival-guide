// The IndexedDB database (Dexie). Only files in src/data/ may import this.
import Dexie, { type Table } from 'dexie';
import { siteInfo } from '../config/site';
import { migrateRecord } from './migrations';
import type { Game, GameEventRecord, GameNight, Player, Seat } from './schemas/game';
import type { Note } from './schemas/notes';
import type {
  CharacterNote, CharacterSet, Checklist, DeathStory, HouseCharacter, ReadAloudText, Script,
} from './schemas/content';
import type { QuizFlag, QuizProgress } from './schemas/quiz';
import type { AudioTrack, Setting } from './schemas/settings';

export class StorytellerDatabase extends Dexie {
  gameNights!: Table<GameNight, string>;
  games!: Table<Game, string>;
  gameEvents!: Table<GameEventRecord, string>;
  players!: Table<Player, string>;
  seats!: Table<Seat, string>;
  notes!: Table<Note, string>;
  scripts!: Table<Script, string>;
  characterSets!: Table<CharacterSet, string>;
  houseCharacters!: Table<HouseCharacter, string>;
  characterNotes!: Table<CharacterNote, string>;
  readAloud!: Table<ReadAloudText, string>;
  deathStories!: Table<DeathStory, string>;
  checklists!: Table<Checklist, string>;
  quizProgress!: Table<QuizProgress, string>;
  quizFlags!: Table<QuizFlag, string>;
  audioTracks!: Table<AudioTrack, string>;
  settings!: Table<Setting, string>;

  constructor(name: string = siteInfo.slug) {
    super(name);
    this.version(1).stores({
      gameNights: 'id, date, updatedAt',
      games: 'id, nightId, scriptId, status, updatedAt',
      gameEvents: 'id, gameId, [gameId+sequence], updatedAt',
      players: 'id, name, updatedAt',
      seats: 'id, gameId, playerId, updatedAt',
      notes: 'id, gameId, nightId, type, updatedAt',
      scripts: 'id, name, updatedAt',
      characterSets: 'id, scriptId, playerCount, updatedAt',
      houseCharacters: 'id, baseId, updatedAt',
      characterNotes: 'id, characterId, updatedAt',
      readAloud: 'id, category, updatedAt',
      deathStories: 'id, when, updatedAt',
      checklists: 'id, phase, updatedAt',
      quizProgress: 'id, questionId, dueAt, updatedAt',
      quizFlags: 'id, questionId, updatedAt',
      audioTracks: 'id, slot, updatedAt',
      settings: 'id, key, updatedAt',
    });
    // Version 2: character sets gain setup numbers. Stored sets are brought up to date in place.
    this.version(2).stores({}).upgrade((transaction) => transaction.table('characterSets').toCollection().modify((record: Record<string, unknown>) => {
      Object.assign(record, migrateRecord(record, 'characterSets'));
    }));
  }
}

let database: StorytellerDatabase | undefined;

/** The shared database, opened on first use. */
export function getDatabase(): StorytellerDatabase {
  database ??= new StorytellerDatabase();
  return database;
}

/** Replaces the shared database (tests use a fresh name each time). */
export function useDatabaseForTests(name: string): StorytellerDatabase {
  database = new StorytellerDatabase(name);
  return database;
}

export type TableName = {
  [Key in keyof StorytellerDatabase]: StorytellerDatabase[Key] extends Table<unknown, string> ? Key : never;
}[keyof StorytellerDatabase];

export const allTableNames: TableName[] = [
  'gameNights', 'games', 'gameEvents', 'players', 'seats', 'notes', 'scripts', 'characterSets', 'houseCharacters',
  'characterNotes', 'readAloud', 'deathStories', 'checklists', 'quizProgress', 'quizFlags', 'audioTracks', 'settings',
];
