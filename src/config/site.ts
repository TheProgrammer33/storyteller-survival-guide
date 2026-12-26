// The site's name and storage slug, kept in one place so a rename touches one file.

/** Site identity (spec section "Site name"). */
export const siteInfo = {
  name: "The Storyteller's Survival Guide",
  shortName: 'Survival Guide',
  slug: 'storyteller-site',
  description: 'A private helper for the Storyteller of in-person Blood on the Clocktower games.',
  disclaimer:
    'Unofficial fan-made tool. Not affiliated with or endorsed by The Pandemonium Institute. ' +
    'Blood on the Clocktower is a trademark of Steven Medway and The Pandemonium Institute.',
} as const;
