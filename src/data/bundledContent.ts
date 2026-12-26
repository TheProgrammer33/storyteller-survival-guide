// Seeds the bundled read-aloud texts and death stories once. Stable ids, and a deleted item is never brought back.
import { bundledDeathStories, bundledTexts } from '../content/readAloud';
import { repositories } from './repositories';

export async function ensureBundledContent(): Promise<void> {
  const texts = await repositories.readAloud.listIncludingDeleted();
  const missingTexts = bundledTexts.filter((text) => !texts.some((record) => record.id === `bundled:read:${text.id}`));
  for (const text of missingTexts) {
    await repositories.readAloud.create({ id: `bundled:read:${text.id}`, category: text.category, title: text.title, text: text.text, source: 'bundled', hidden: false, favorite: false, lastUsedAt: null, queuedFor: null, needsReview: [] });
  }
  const stories = await repositories.deathStories.listIncludingDeleted();
  const missingStories = bundledDeathStories.filter((story) => !stories.some((record) => record.id === `bundled:death:${story.id}`));
  for (const story of missingStories) {
    await repositories.deathStories.create({ id: `bundled:death:${story.id}`, when: story.when, text: story.text, source: 'bundled', hidden: false, favorite: false, lastUsedAt: null, needsReview: [] });
  }
}
