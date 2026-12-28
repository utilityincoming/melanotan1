/** Finds links in built HTML that lead nowhere, including #fragments. */
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface BrokenLink {
  file: string;
  line: number;
  target: string;
  why: string;
}

const pagePath = (file: string) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`;
const idsIn = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));

export function findBrokenLinks(dist: string, origin: string): BrokenLink[] {
  const root = resolve(dist);
  const broken: BrokenLink[] = [];
  for (const file of globSync('**/*.html', { cwd: root }).sort()) {
    const html = readFileSync(join(root, file), 'utf8');
    const base = origin + pagePath(file.replaceAll('\\', '/'));
    for (const m of html.matchAll(/\s(?:href|src|content)="([^"]+)"/g)) {
      const raw = m[1]!.replaceAll('&amp;', '&');
      const isContent = m[0].trimStart().startsWith('content');
      if (isContent && !raw.startsWith(`${origin}/`)) continue;
      if (/^(?:mailto|data):/.test(raw)) continue;
      const url = new URL(raw, base);
      if (url.origin !== origin) continue;

      const add = (why: string) =>
        broken.push({ file, line: html.slice(0, m.index).split('\n').length, target: raw, why });
      const path = decodeURIComponent(url.pathname);
      const target = join(root, path.endsWith('/') ? `${path}index.html` : path);
      if (!existsSync(target)) add('no such page or file');
      else if (statSync(target).isDirectory()) add('needs a trailing slash');
      else if (url.hash && !idsIn(readFileSync(target, 'utf8')).has(decodeURIComponent(url.hash.slice(1)))) {
        add('no such #fragment');
      }
    }
  }
  return broken;
}
