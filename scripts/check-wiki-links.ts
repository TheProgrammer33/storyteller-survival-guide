// Checks the wiki links the site shows: one per character, and every quiz source.
// Offline by default: each link must be on the wiki and use the expected page-title format.
// With --online it also asks the wiki for each page (one request every 300 ms) and lists any that are missing.
// The site itself never contacts the wiki; it only shows links. Run: npx tsx scripts/check-wiki-links.ts [--online]
import { allRoles } from '../src/official/roles';
import { wikiUrl } from '../src/official/wiki';
import { allQuestions } from '../src/rules/quiz/bank';

const base = 'https://wiki.bloodontheclocktower.com/';
const urls = new Set<string>();
for (const role of allRoles()) urls.add(wikiUrl(role.id));
for (const question of allQuestions()) for (const source of question.sources) urls.add(source);

const problems: string[] = [];
for (const url of urls) {
  if (!url.startsWith(base)) problems.push(`Not a wiki link: ${url}`);
  else if (/ /.test(url) || url.endsWith('_')) problems.push(`Badly formed: ${url}`);
}

if (process.argv.includes('--online')) {
  for (const url of urls) {
    const response = await fetch(url, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
    if (!response || response.status >= 400) problems.push(`Missing page (${response?.status ?? 'no answer'}): ${url}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

console.log(`Checked ${urls.size} wiki links${process.argv.includes('--online') ? ' online' : ''}.`);
if (problems.length) {
  console.error(problems.join('\n'));
  console.error('Fix a wrong page title in wikiTitleOverrides (src/official/wiki.ts).');
  process.exit(1);
}
console.log('All wiki links look right.');
