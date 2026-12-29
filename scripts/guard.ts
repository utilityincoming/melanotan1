/**
 * Runs the editorial checks over everything that is published.
 *   node scripts/guard.ts [project root]
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { registryProblems } from '../src/lib/provenance.ts';
import type { Reference } from '../src/data/references.ts';
import { chapterMetadataProblems, duplicateObjectProperties, timelineProblems, launchProblems } from '../src/lib/release-integrity.ts';
import type { TimelineEvent } from '../src/data/timeline.ts';
import {
  formatProblem,
  guardChapter,
  guardSource,
  readFrontmatter,
  type GuardContext,
  type Problem,
  type UsedWaiver,
} from '../src/lib/guard.ts';

const root = resolve(process.argv[2] ?? '.');
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');
const glob = (pattern: string) =>
  globSync(pattern, { cwd: root })
    .map((f) => f.replaceAll('\\', '/'))
    .sort();

const referencesFile = resolve(root, 'src/data/references.ts');
if (!existsSync(referencesFile)) throw new Error(`Not found: ${referencesFile}`);
const { references } = (await import(pathToFileURL(referencesFile).href)) as {
  references: Reference[];
};

const chapters = glob('src/content/chapters/**/*.{md,mdx}');
const timelineFile = 'src/data/timeline.ts';
const configurationFile = 'src/config.ts';
const { timeline } = await import(pathToFileURL(resolve(root, timelineFile)).href) as { timeline: TimelineEvent[] };
const { site } = await import(pathToFileURL(resolve(root, configurationFile)).href) as { site: { launched: boolean; author?: { name: string; credential: string }; corrections: string } };

const pages = glob('src/pages/**/*.astro');
const others = [...glob('src/{components,layouts}/**/*.astro'), ...glob('src/data/*.ts'), 'src/config.ts'].filter(
  (f) => existsSync(resolve(root, f)),
);

const routes = new Set<string>();
for (const f of glob('public/**/*')) routes.add(`/${f.slice('public/'.length)}`);
for (const f of glob('src/pages/**/*.{astro,ts}')) {
  const path = f.slice('src/pages/'.length);
  if (path.includes('[') || path === '404.astro') continue;
  if (path.endsWith('.ts')) routes.add(`/${path.slice(0, -3)}`);
  else routes.add(`/${path.replace(/(?:^|\/)index\.astro$/, '/').replace(/\.astro$/, '/')}`.replace('//', '/'));
}
for (const f of chapters) {
  if (readFrontmatter(read(f)).data.status !== 'published') continue;
  routes.add(`/chapters/${f.slice('src/content/chapters/'.length).replace(/\.mdx?$/, '')}/`);
}

const ctx: GuardContext = {
  references: new Map(references.map((r) => [r.id, r.verified && Boolean(r.verifiedOn)])),
  allowedUrls: new Set(references.map((r) => r.url)),
  routes,
};

const problems: Problem[] = registryProblems(references).map((message) => ({ check: 'citation', file: 'src/data/references.ts', line: 1, message }));
for (const file of ['src/data/references.ts', timelineFile, configurationFile]) problems.push(...duplicateObjectProperties(file, read(file)));
for (const message of timelineProblems(timeline)) problems.push({ check: 'integrity', file: timelineFile, line: 1, message });
for (const message of launchProblems({ ...site, byline: site.author?.credential.trim() ? site.author.name : '' }, chapters.map(file => ({ draft: readFrontmatter(read(file)).data.status !== 'published' })))) {
  problems.push({ check: 'integrity', file: configurationFile, line: 1, message });
}
const used: UsedWaiver[] = [];
const unused: UsedWaiver[] = [];
for (const f of chapters) {
  const source = read(f);
  problems.push(...chapterMetadataProblems(f, source));
  const result = guardChapter(f, source, ctx);
  problems.push(...result.problems);
  used.push(...result.waiversUsed);
  unused.push(...result.waiversUnused);
}
for (const f of [...pages, ...others]) problems.push(...guardSource(f, read(f), ctx));

console.log(`guard: checked ${chapters.length} chapters and ${pages.length + others.length} other files`);
console.log(`guard: ${used.length} waiver(s) used`);
for (const w of used) console.log(`  ${w.file}:${w.line}  "${w.text}"\n    reason: ${w.reason}`);
for (const w of unused) console.warn(`guard: unused waiver, remove it: ${w.file}:${w.line}  "${w.text}"`);

if (problems.length) {
  console.error(`\nguard: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  ${formatProblem(p)}`);
  process.exit(1);
}
console.log('guard: passed');
