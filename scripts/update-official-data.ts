// Downloads the official botc-release data, validates it, copies it into the project and prints what changed.
// Usage: npm run update-data            (downloads from GitHub)
//        npm run update-data -- --from <path to a botc-release clone>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { rolesFileSchema, jinxFileSchema, nightSheetSchema } from '../src/official/schemas';

const repository = 'ThePandemoniumInstitute/botc-release';
const projectRoot = path.resolve(import.meta.dirname, '..');
const dataTarget = path.join(projectRoot, 'src/content/official');
const iconTarget = path.join(projectRoot, 'public/icons');
const communityTarget = path.join(projectRoot, 'public/community');

function readArgument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
  return response.text();
}

async function fetchBytes(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

interface SourceFiles { roles: string; jinxes: string; nightsheet: string; commit: string; binaries: Map<string, Buffer> }

async function loadFromGitHub(): Promise<SourceFiles> {
  const commitInfo = JSON.parse(await fetchText(`https://api.github.com/repos/${repository}/commits/main`));
  const commit: string = commitInfo.sha;
  const raw = `https://raw.githubusercontent.com/${repository}/${commit}/resources/`;
  const tree = JSON.parse(await fetchText(`https://api.github.com/repos/${repository}/git/trees/${commit}?recursive=1`));
  const binaries = new Map<string, Buffer>();
  for (const entry of tree.tree as { path: string }[]) {
    const match = /^resources\/((characters\/.+\.webp)|(community\/.+\.png))$/.exec(entry.path);
    if (match?.[1]) binaries.set(match[1], await fetchBytes(raw + match[1]));
  }
  return {
    roles: await fetchText(raw + 'data/roles.json'),
    jinxes: await fetchText(raw + 'data/jinxes.json'),
    nightsheet: await fetchText(raw + 'data/nightsheet.json'),
    commit,
    binaries,
  };
}

function listFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

function loadFromClone(clonePath: string): SourceFiles {
  const resources = path.join(clonePath, 'resources');
  const commit = execFileSync('git', ['-C', clonePath, 'rev-parse', 'HEAD']).toString().trim();
  const binaries = new Map<string, Buffer>();
  for (const folder of ['characters', 'community']) {
    for (const file of listFiles(path.join(resources, folder))) {
      if (/\.(webp|png)$/.test(file)) binaries.set(path.relative(resources, file).replace(/\\/g, '/'), fs.readFileSync(file));
    }
  }
  const read = (name: string) => fs.readFileSync(path.join(resources, 'data', name), 'utf8');
  return { roles: read('roles.json'), jinxes: read('jinxes.json'), nightsheet: read('nightsheet.json'), commit, binaries };
}

function readExisting<T>(file: string): T | undefined {
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as T) : undefined;
}

function describeRoleChanges(oldRoles: { id: string; ability: string }[] | undefined, newRoles: { id: string; ability: string }[]) {
  if (!oldRoles) return [`First import: ${newRoles.length} characters.`];
  const oldById = new Map(oldRoles.map((role) => [role.id, role]));
  const newIds = new Set(newRoles.map((role) => role.id));
  const lines: string[] = [];
  for (const role of newRoles) {
    const previous = oldById.get(role.id);
    if (!previous) lines.push(`Added character: ${role.id}`);
    else if (previous.ability !== role.ability) lines.push(`Ability changed: ${role.id}`);
  }
  for (const role of oldRoles) if (!newIds.has(role.id)) lines.push(`Removed character: ${role.id}`);
  return lines.length ? lines : ['No character changes.'];
}

/** Writes icons.json: character id -> served icon paths for the plain, good and evil versions. */
function writeIconIndex(binaries: Map<string, Buffer>) {
  const index: Record<string, { plain?: string; good?: string; evil?: string }> = {};
  for (const relative of binaries.keys()) {
    const match = /^characters\/(.+)\/([a-z0-9]+?)(_g|_e)?\.webp$/.exec(relative);
    if (!match?.[1] || !match[2]) continue;
    const entry = (index[match[2]] ??= {});
    const served = `icons/${match[1]}/${match[2]}${match[3] ?? ''}.webp`;
    if (match[3] === '_g') entry.good = served;
    else if (match[3] === '_e') entry.evil = served;
    else entry.plain = served;
  }
  fs.writeFileSync(path.join(dataTarget, 'icons.json'), JSON.stringify(index, null, 1) + '\n');
}

async function main() {
  const clonePath = readArgument('--from');
  const source = clonePath ? loadFromClone(clonePath) : await loadFromGitHub();
  const roles = rolesFileSchema.parse(JSON.parse(source.roles));
  const jinxes = jinxFileSchema.parse(JSON.parse(source.jinxes));
  const nightsheet = nightSheetSchema.parse(JSON.parse(source.nightsheet));

  fs.mkdirSync(dataTarget, { recursive: true });
  const changes = describeRoleChanges(readExisting(path.join(dataTarget, 'roles.json')), roles);
  fs.writeFileSync(path.join(dataTarget, 'roles.json'), JSON.stringify(roles, null, 1) + '\n');
  fs.writeFileSync(path.join(dataTarget, 'jinxes.json'), JSON.stringify(jinxes, null, 1) + '\n');
  fs.writeFileSync(path.join(dataTarget, 'nightsheet.json'), JSON.stringify(nightsheet, null, 1) + '\n');

  let iconCount = 0;
  for (const [relative, bytes] of source.binaries) {
    const target = relative.startsWith('characters/')
      ? path.join(iconTarget, relative.slice('characters/'.length))
      : path.join(communityTarget, relative.slice('community/'.length));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes);
    if (relative.endsWith('.webp')) iconCount += 1;
  }
  writeIconIndex(source.binaries);
  const jinxPairs = jinxes.reduce((total, entry) => total + entry.jinx.length, 0);
  const sourceInfo = {
    repository,
    commit: source.commit,
    fetchedAt: new Date().toISOString().slice(0, 10),
    counts: { roles: roles.length, jinxPairs, icons: iconCount },
  };
  fs.writeFileSync(path.join(dataTarget, 'source.json'), JSON.stringify(sourceInfo, null, 1) + '\n');
  console.log(`Official data from ${repository} @ ${source.commit}`);
  console.log(`${roles.length} characters, ${jinxPairs} jinx pairs, ${iconCount} icons.`);
  for (const line of changes) console.log('  ' + line);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
