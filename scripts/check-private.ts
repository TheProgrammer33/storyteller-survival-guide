// Fails if anything from private/ appears in files git would commit or in the built site. Run: npm run check-private
// Checks tracked files and new files git would pick up (git ls-files --cached --others --exclude-standard), and dist/.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { findPrivateLeaks, fingerprintsFrom, type FileText } from '../src/privacy/privateCheck';
import roles from '../src/content/official/roles.json' with { type: 'json' };

const root = process.cwd();
const textExtensions = /\.(ts|tsx|js|mjs|cjs|json|md|html|css|txt|yml|yaml|webmanifest|svg|map)$/i;

function readText(path: string): string | null {
  if (!textExtensions.test(path) || statSync(path).size > 20_000_000) return '';
  return readFileSync(path, 'utf8');
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]));
}

const gitFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const distFiles = existsSync(join(root, 'dist')) ? walk(join(root, 'dist')).map((path) => relative(root, path)) : [];
const files: FileText[] = [...gitFiles, ...distFiles]
  .filter((path) => existsSync(join(root, path)))
  .map((path) => ({ path, text: readText(join(root, path)) ?? '' }));

const starterPath = join(root, 'private', 'starter-data.json');
// Official ability and flavor text may appear in the starter file too; it is public, so it is not a leak.
const official = new Set((roles as { ability?: string; flavor?: string }[]).flatMap((role) => [role.ability, role.flavor]).filter((text): text is string => Boolean(text)).map((text) => text.toLowerCase().replace(/\s+/g, ' ').trim()));
const fingerprints = existsSync(starterPath) ? fingerprintsFrom(JSON.parse(readFileSync(starterPath, 'utf8')), official) : [];
const audioDir = join(root, 'private', 'audio');
const audioNames = existsSync(audioDir) ? readdirSync(audioDir) : [];

const leaks = findPrivateLeaks(files, fingerprints, audioNames);
console.log(`Checked ${files.length} files against ${fingerprints.length} private text fingerprints and ${audioNames.length} private sound names.`);
if (leaks.length) {
  console.error(`Private content found:\n${leaks.map((leak) => `  ${leak.path} ${leak.reason}`).join('\n')}`);
  process.exit(1);
}
if (!existsSync(starterPath)) console.log('No private/starter-data.json here, so only the folder rule was checked.');
console.log('No private content found.');
