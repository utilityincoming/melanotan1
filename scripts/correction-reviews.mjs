import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { timeline } from '../src/data/timeline.ts';

// A review covers one original publication and one published correction.
// The two identifiers below refer to the same notice in different indexes.
export const reviews = [
  {
    id: 'chhajlani-wikberg-1992', pmid: '1516719', doi: '10.1016/0014-5793(92)80820-7',
    correctionPmid: '8706868', correctionDoi: '10.1016/0014-5793(96)81375-5',
    reviewedOn: '2026-12-28', scope: '7fa4466cc8c56ecb2855b1fce32d8d6fe8422b1db72fda545dc7fe6559ce7474',
    rationale: 'The 1996 erratum corrects the receptor sequence in Figure 2. The chapter and timeline cite the independent reports in 1992 and do not reproduce that sequence.',
  },
  {
    id: 'minder-2025', pmid: '39011756', doi: '10.1111/liv.16027',
    correctionPmid: '39431602', correctionDoi: '10.1111/liv.16104',
    reviewedOn: '2026-12-28', scope: 'af876198cbe44b051cc37fe9515ba9274c8ea4c06622853c1b7e89ed18db5e49',
    rationale: 'The publisher replaced low-resolution images in Figures 1 to 4. The EPP chapter and timeline rely on prose and do not reproduce these images.',
  },
];

export function scopeOf(record) {
  const uses = record.referencedIn.map(({ path }) => {
    const { pathname, hash } = new URL(path);
    const match = /^\/chapters\/([a-z0-9-]+)\/$/.exec(pathname);
    if (match) {
      const body = readFileSync('src/content/chapters/' + match[1] + '.mdx', 'utf8')
        .replaceAll('\r', '').split('\n---\n').slice(1).join('\n---\n');
      if (body && body.includes(record.id)) return [path, body];
    }
    const event = timeline.find(e => '#event-' + e.id === hash && e.sources.includes(record.id));
    if (pathname === '/timeline/' && event) return [path, event];
    return null;
  });
  if (!uses.length || uses.includes(null)) return null;
  return createHash('sha256').update(JSON.stringify(uses)).digest('hex');
}

export function reviewedCorrection(record, item, scope = scopeOf) {
  if (!record || item.state !== 'notice' || !item.notice) return false;
  return reviews.some(r => r.id === record.id && r.pmid === record.pmid && r.doi === record.doi &&
    ((item.source === 'PubMed' && item.kind === 'ErratumIn' && item.notice === r.correctionPmid) ||
     (item.source === 'Crossref' && item.kind === 'correction' && item.notice === r.correctionDoi)) &&
    r.scope === scope(record));
}
