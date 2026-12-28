/**
 * Checks every internal link in the built site.
 *   node scripts/check-links.ts [dist] [origin]
 */
import { findBrokenLinks } from '../src/lib/links.ts';

const dist = process.argv[2] ?? 'dist';
const origin = process.argv[3] ?? 'https://melanotan1.com';
const broken = findBrokenLinks(dist, origin);
for (const b of broken) console.error(`  ${dist}/${b.file}:${b.line}  [link] ${b.target}: ${b.why}`);
if (broken.length) {
  console.error(`links: ${broken.length} broken`);
  process.exit(1);
}
console.log('links: passed');
