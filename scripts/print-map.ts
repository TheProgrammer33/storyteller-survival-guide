// Prints the "Project structure" file tables for the README from each file's top comment. Run: npx tsx scripts/print-map.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const collapsed = new Set(['src/rules/characters/bmr', 'src/rules/characters/snv', 'src/rules/characters/tb']);

/** The first comment line(s) of a file, up to the first full stop or 120 characters. */
function jobOf(file: string): string {
  const lines = readFileSync(file, 'utf8').split('\n');
  const comment: string[] = [];
  for (const line of lines) {
    if (!line.startsWith('//')) break;
    comment.push(line.replace(/^\/\/\s?/, '').trim());
  }
  const text = comment.join(' ').replace(/\s+/g, ' ').trim();
  const firstSentence = /^(.+?\.)(\s|$)/.exec(text)?.[1] ?? text;
  return firstSentence.replace(/\|/g, '\\|');
}

function folder(relative: string): string {
  const full = path.join(root, relative);
  const entries = readdirSync(full).sort((first, second) => first.localeCompare(second, 'en', { sensitivity: 'base' }));
  const files = entries.filter((name) => /\.(ts|tsx)$/.test(name) && statSync(path.join(full, name)).isFile());
  const folders = entries.filter((name) => statSync(path.join(full, name)).isDirectory());
  let out = '';
  if (files.length) {
    if (collapsed.has(relative)) out += `\`${relative}/\`: one module per character (${files.length} files), named by character id.\n\n`;
    else out += `\`${relative}/\`\n\n| File | Job |\n|---|---|\n${files.map((name) => `| \`${name}\` | ${jobOf(path.join(full, name))} |`).join('\n')}\n\n`;
  }
  for (const name of folders) out += folder(`${relative}/${name}`);
  return out;
}

process.stdout.write(folder('scripts') + folder('src'));
