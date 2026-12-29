// Imports the owner's starter-data.json through Settings, Import (spec section 15). Never bundled into the site.
// Every record gets a stable id from its place in the file, so importing twice makes no duplicates.
import { z } from 'zod';
import { stableId } from '../utils/ids';
import { nowIso } from '../utils/time';
import { recordSchemaVersion, type BaseRecord } from './schemas/base';
import type { SetupCharacter } from './schemas/game';
import type { CharacterNote, CharacterSet, Checklist, DeathStory, HouseCharacter, ReadAloudText, Script } from './schemas/content';
import { checklistPhases, deathStoryKinds } from './schemas/content';
import { repositories, type Repositories } from './repositories';
import { readNamedList, writeNamedList } from './settingsStore';
import { baseScriptCharacters, isBaseEdition } from '../official/editions';
import { ensureOfficialScripts } from './officialScripts';

const review = z.array(z.string()).optional();

const starterCharacterSchema = z.looseObject({
  id: z.string(),
  bluffs: z.array(z.string()).optional(),
  note: z.string().optional(),
  believes: z.string().optional(),
  shows: z.string().optional(),
  redHerring: z.string().optional(),
  between: z.array(z.string()).optional(),
});

export const starterFileSchema = z.looseObject({
  format: z.literal('storyteller-site-starter'),
  version: z.literal(1),
  exportedFrom: z.string().optional(),
  /** Past games are not imported (owner decision, December 2026). The key is read only to count what is skipped. */
  gameNights: z.array(z.looseObject({ games: z.array(z.unknown()).default([]) })).default([]),
  setups: z.array(z.looseObject({
    id: z.string(), title: z.string(), script: z.string(), playerCount: z.number().int().nullable().default(null),
    characters: z.array(starterCharacterSchema), played: z.boolean().optional(), note: z.string().optional(),
    needsReview: review, fabledOrLoric: z.array(z.string()).optional(),
  })).default([]),
  setupIdeas: z.array(z.object({ playerCount: z.number().int().nullable().default(null), script: z.string(), characters: z.array(z.string()), note: z.string().optional() })).default([]),
  scripts: z.array(z.object({ id: z.string(), name: z.string(), basedOn: z.string().optional(), remove: z.array(z.string()).default([]), add: z.array(z.string()).default([]), characters: z.array(z.string()).optional() })).default([]),
  houseCharacters: z.array(z.object({ id: z.string(), replaces: z.string(), name: z.string(), title: z.string(), ability: z.string(), needsReview: review })).default([]),
  readAloud: z.array(z.object({ id: z.string(), category: z.string(), title: z.string(), text: z.string(), needsReview: review })).default([]),
  deathStories: z.array(z.object({ id: z.string(), when: z.enum(deathStoryKinds), text: z.string(), needsReview: review })).default([]),
  checklists: z.array(z.object({ phase: z.enum(checklistPhases), items: z.array(z.string()) })).default([]),
  punishments: z.array(z.object({ level: z.string(), text: z.string() })).default([]),
  zenomancer: z.object({ intro: z.string().default(''), goals: z.array(z.looseObject({ when: z.string(), text: z.string(), tags: z.array(z.string()).default([]), note: z.string().optional() })).default([]) }).optional(),
  standingReminders: z.array(z.object({ character: z.string(), text: z.string() })).default([]),
  wantedCharacters: z.array(z.string()).default([]),
});
export type StarterFile = z.infer<typeof starterFileSchema>;

export interface Punishment { level: string; text: string }
export interface ZenomancerGoal { when: string; text: string; tags: string[]; note?: string }
export interface ZenomancerList { intro: string; goals: ZenomancerGoal[] }

/** Maps a script key in the file to a Script record id. Base scripts keep their edition id. */
export function starterScriptId(key: string): string {
  return isBaseEdition(key) ? key : stableId(`starter:script:${key}`);
}

function base(key: string): BaseRecord {
  const timestamp = nowIso();
  return { id: stableId(key), createdAt: timestamp, updatedAt: timestamp, deletedAt: null, schemaVersion: recordSchemaVersion };
}

function setupCharacter(character: z.infer<typeof starterCharacterSchema>): SetupCharacter {
  return {
    characterId: character.id,
    ...(character.bluffs ? { bluffs: character.bluffs } : {}),
    ...(character.note ? { note: character.note } : {}),
    ...(character.believes ? { believes: character.believes } : {}),
    ...(character.shows ? { shows: character.shows } : {}),
    ...(character.redHerring ? { redHerring: character.redHerring } : {}),
    ...(character.between ? { between: character.between } : {}),
  };
}

function demonBluffs(characters: readonly SetupCharacter[]): string[] {
  return characters.find((character) => character.bluffs && character.bluffs.length > 0)?.bluffs ?? [];
}

interface Planned<T extends BaseRecord> {
  table: keyof Repositories;
  label: string;
  records: T[];
}

export interface ImportPlan {
  file: StarterFile;
  groups: Planned<BaseRecord>[];
  listCounts: { penalties: number; zenomancerGoals: number; standingReminders: number; wantedCharacters: number };
  /** Games found in the file's gameNights, which are skipped on purpose. */
  skippedGames: number;
}

/** Parses a starter file. Throws a readable error if it is not one. */
export function parseStarterFile(text: string): StarterFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const parsed = starterFileSchema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new Error(`This is not a starter-data file (format "storyteller-site-starter", version 1). First problem: ${first?.path.join('.') ?? ''} ${first?.message ?? ''}`.trim());
  }
  return parsed.data;
}

/** Builds every record the import would write, without writing anything. */
export function planStarterImport(file: StarterFile): ImportPlan {
  // Past games are never imported: history starts with the first game recorded in the site.
  const skippedGames = file.gameNights.reduce((total, night) => total + night.games.length, 0);

  const sets: CharacterSet[] = file.setups.map((setup) => {
    const characters = setup.characters.map(setupCharacter);
    const key = `starter:set:${setup.id}`;
    return {
      ...base(key), needsReview: setup.needsReview ?? [], importKey: key, title: setup.title, scriptId: starterScriptId(setup.script),
      playerCount: setup.playerCount, characters, demonBluffs: demonBluffs(characters), fabled: setup.fabledOrLoric ?? [], setupNumbers: {},
      notes: setup.note ?? '', playedCount: setup.played ? 1 : 0, isIdea: false,
    };
  });
  file.setupIdeas.forEach((idea, index) => {
    const key = `starter:idea:${index}`;
    sets.push({
      ...base(key), needsReview: [], importKey: key, title: `Idea: ${idea.characters.length} chosen characters`, scriptId: starterScriptId(idea.script),
      playerCount: idea.playerCount, characters: idea.characters.map((id) => ({ characterId: id })), demonBluffs: [], fabled: [], setupNumbers: {},
      notes: idea.note ?? 'A partial idea: the rest still needs choosing.', playedCount: 0, isIdea: true,
    });
  });

  const scripts: Script[] = file.scripts.map((script) => {
    const startFrom = script.characters ?? (script.basedOn && isBaseEdition(script.basedOn) ? baseScriptCharacters(script.basedOn) : []);
    const characterIds = [...startFrom.filter((id) => !script.remove.includes(id)), ...script.add.filter((id) => !startFrom.includes(id))];
    return {
      ...base(`starter:script:${script.id}`), needsReview: [], importKey: `script:${script.id}`, name: script.name, author: '', characterIds,
      source: 'import', basedOn: script.basedOn ?? null, meta: null, customCharacters: [], houseRuleIds: [],
    };
  });

  const houseCharacters: HouseCharacter[] = file.houseCharacters.map((house) => ({
    ...base(`starter:house:${house.id}`), needsReview: house.needsReview ?? [], importKey: `house:${house.id}`, baseId: house.replaces,
    name: house.name, title: house.title, ability: house.ability,
  }));

  const readAloud: ReadAloudText[] = file.readAloud.map((text) => ({
    ...base(`starter:read:${text.id}`), needsReview: text.needsReview ?? [], importKey: `read:${text.id}`, category: text.category,
    title: text.title, text: text.text, source: 'import', hidden: false, favorite: false, lastUsedAt: null, queuedFor: null,
  }));

  const deathStories: DeathStory[] = file.deathStories.map((story) => ({
    ...base(`starter:death:${story.id}`), needsReview: story.needsReview ?? [], importKey: `death:${story.id}`, when: story.when,
    text: story.text, source: 'import', hidden: false, favorite: false, lastUsedAt: null,
  }));

  const checklists: Checklist[] = file.checklists.map((checklist) => ({
    ...base(`checklist:${checklist.phase}`), phase: checklist.phase, items: checklist.items,
  }));

  const noteIds = new Set([...file.wantedCharacters, ...file.standingReminders.map((reminder) => reminder.character)]);
  const characterNotes: CharacterNote[] = [...noteIds].map((characterId) => ({
    ...base(`characterNote:${characterId}`), characterId, text: '', wantToTry: file.wantedCharacters.includes(characterId), owned: true,
    standingReminders: file.standingReminders.filter((reminder) => reminder.character === characterId).map((reminder) => reminder.text),
  }));

  const groups: Planned<BaseRecord>[] = [
    { table: 'characterSets', label: 'Character sets and ideas', records: sets },
    { table: 'scripts', label: 'Scripts', records: scripts },
    { table: 'houseCharacters', label: 'House characters', records: houseCharacters },
    { table: 'readAloud', label: 'Read-aloud texts', records: readAloud },
    { table: 'deathStories', label: 'Death stories', records: deathStories },
    { table: 'checklists', label: 'Checklists', records: checklists },
    { table: 'characterNotes', label: 'Character notes (want to try, standing reminders)', records: characterNotes },
  ];
  return {
    file,
    groups,
    listCounts: {
      penalties: file.punishments.length,
      zenomancerGoals: file.zenomancer?.goals.length ?? 0,
      standingReminders: file.standingReminders.length,
      wantedCharacters: file.wantedCharacters.length,
    },
    skippedGames,
  };
}

export interface PreviewRow {
  label: string;
  total: number;
  alreadyThere: number;
}

/** Counts for the preview: how many records, and how many are already in the database from a past import. */
export async function previewStarterImport(plan: ImportPlan): Promise<PreviewRow[]> {
  const rows: PreviewRow[] = [];
  for (const group of plan.groups) {
    const repository = repositories[group.table] as unknown as { get(id: string): Promise<BaseRecord | undefined> };
    let alreadyThere = 0;
    for (const record of group.records) if (await repository.get(record.id)) alreadyThere += 1;
    rows.push({ label: group.label, total: group.records.length, alreadyThere });
  }
  rows.push({ label: 'Penalties', total: plan.listCounts.penalties, alreadyThere: 0 });
  rows.push({ label: 'Zenomancer goals', total: plan.listCounts.zenomancerGoals, alreadyThere: 0 });
  return rows;
}

export interface ImportResult {
  added: number;
  skipped: number;
}

/**
 * Writes the plan. Records already present (same stable id) are left alone, so the owner's later edits survive a
 * second import. Character notes are merged: want-to-try and standing reminders are added, nothing is removed.
 */
export async function applyStarterImport(plan: ImportPlan): Promise<ImportResult> {
  await ensureOfficialScripts();
  let added = 0;
  let skipped = 0;
  for (const group of plan.groups) {
    const repository = repositories[group.table] as unknown as {
      get(id: string): Promise<BaseRecord | undefined>;
      put(record: BaseRecord): Promise<BaseRecord>;
    };
    for (const record of group.records) {
      const existing = await repository.get(record.id);
      if (!existing) {
        await repository.put(record);
        added += 1;
        continue;
      }
      if (group.table === 'characterNotes') {
        const old = existing as CharacterNote;
        const incoming = record as CharacterNote;
        await repositories.characterNotes.put({
          ...old,
          wantToTry: old.wantToTry || incoming.wantToTry,
          standingReminders: [...new Set([...old.standingReminders, ...incoming.standingReminders])],
        });
      }
      skipped += 1;
    }
  }
  const penalties = await readNamedList<Punishment>('penalties');
  const newPenalties = plan.file.punishments.filter((item) => !penalties.some((old) => old.text === item.text));
  if (newPenalties.length > 0) await writeNamedList('penalties', [...penalties, ...newPenalties]);
  if (plan.file.zenomancer) {
    const existing = await readNamedList<ZenomancerList>('zenomancer');
    const current = existing[0] ?? { intro: '', goals: [] };
    const goals = [...current.goals, ...plan.file.zenomancer.goals.filter((goal) => !current.goals.some((old) => old.text === goal.text))];
    await writeNamedList<ZenomancerList>('zenomancer', [{ intro: current.intro || plan.file.zenomancer.intro, goals }]);
  }
  return { added, skipped };
}

/** The sentence from the owner's speech that is looser than the rules (spec section 15). */
export const looseRuleSentence = 'It is not possible for two people to be the same character.';
export const looseRuleNote = 'A few characters, such as the Village Idiot and Legion, are exceptions.';
