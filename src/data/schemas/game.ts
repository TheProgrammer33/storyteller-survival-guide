// Records for game nights, games, seats, players and the event log.
import { z } from 'zod';
import { baseRecordShape, needsReviewShape } from './base';

export const checklistTickSchema = z.object({ text: z.string(), done: z.boolean() });

export const gameNightSchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  date: z.string(),
  announcements: z.string().default(''),
  themeTextId: z.string().nullable().default(null),
  checklist: z.array(checklistTickSchema).default([]),
  imported: z.boolean().default(false),
});
export type GameNight = z.infer<typeof gameNightSchema>;

/** One character chosen for a game, with the details it needs (spec section 7). */
export const setupCharacterSchema = z.object({
  characterId: z.string(),
  believes: z.string().optional(),
  bluffs: z.array(z.string()).optional(),
  shows: z.string().optional(),
  between: z.array(z.string()).optional(),
  betweenSeats: z.array(z.number()).optional(),
  redHerring: z.string().optional(),
  redHerringSeat: z.number().optional(),
  grandchild: z.string().optional(),
  grandchildSeat: z.number().optional(),
  twinSeat: z.number().optional(),
  shownMinions: z.array(z.string()).optional(),
  shownMinionSeats: z.array(z.number()).optional(),
  evilTownsfolkSeat: z.number().optional(),
  shownEvilSeat: z.number().optional(),
  minionBluffs: z.array(z.array(z.string())).optional(),
  choice: z.string().optional(),
  isDrunkCopy: z.boolean().optional(),
  note: z.string().optional(),
});
export type SetupCharacter = z.infer<typeof setupCharacterSchema>;

export const gameResultSchema = z.object({
  winner: z.enum(['good', 'evil']).nullable(),
  howEnded: z.string().default(''),
  wentWell: z.string().default(''),
  toChange: z.string().default(''),
});

export const gameSchema = z.object({
  ...baseRecordShape,
  ...needsReviewShape,
  nightId: z.string(),
  number: z.number().int(),
  scriptId: z.string(),
  playerCount: z.number().int().nullable(),
  characters: z.array(setupCharacterSchema).default([]),
  demonBluffs: z.array(z.string()).default([]),
  fabled: z.array(z.string()).default([]),
  travellers: z.array(z.string()).default([]),
  setupNumbers: z.record(z.string(), z.number()).default({}),
  status: z.enum(['setup', 'playing', 'finished', 'incomplete']).default('setup'),
  result: gameResultSchema.nullable().default(null),
  imported: z.boolean().default(false),
  fromSetKey: z.string().optional(),
  startedAt: z.string().nullable().default(null),
  endedAt: z.string().nullable().default(null),
});
export type Game = z.infer<typeof gameSchema>;

export const playerSchema = z.object({
  ...baseRecordShape,
  name: z.string().min(1),
});
export type Player = z.infer<typeof playerSchema>;

/** A seat in a game, clockwise from index 0 (spec section 6). */
export const seatSchema = z.object({
  ...baseRecordShape,
  gameId: z.string(),
  index: z.number().int(),
  playerId: z.string().nullable(),
  name: z.string(),
  characterId: z.string().nullable(),
  believedId: z.string().nullable().default(null),
  isTraveller: z.boolean().default(false),
  travellerAlignment: z.enum(['good', 'evil']).nullable().default(null),
});
export type Seat = z.infer<typeof seatSchema>;

/** One entry in a game's ordered event log (spec section 11). The payload shape depends on `type`. */
export const gameEventSchema = z.object({
  ...baseRecordShape,
  gameId: z.string(),
  sequence: z.number().int(),
  type: z.string(),
  payload: z.record(z.string(), z.unknown()),
  /** Events written by one action share a batch id, so Undo removes them together. */
  batchId: z.string().optional(),
});
export type GameEventRecord = z.infer<typeof gameEventSchema>;
