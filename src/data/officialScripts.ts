// The three base scripts as Script records, created on first run so games can point at them.
import { baseEditions, baseScriptCharacters, editionLabels } from '../official/editions';
import { repositories } from './repositories';

/** Official scripts use the edition id as their record id: tb, bmr, snv. */
export async function ensureOfficialScripts(): Promise<void> {
  for (const edition of baseEditions) {
    const existing = await repositories.scripts.get(edition);
    if (existing) continue;
    await repositories.scripts.create({
      id: edition,
      name: editionLabels[edition] ?? edition,
      author: 'The Pandemonium Institute',
      characterIds: baseScriptCharacters(edition),
      source: 'official',
      basedOn: null,
      meta: null,
      customCharacters: [],
      houseRuleIds: [],
      needsReview: [],
    });
  }
}
