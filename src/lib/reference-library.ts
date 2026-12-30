import { references, type ReferenceType } from '../data/references.ts';
import { allChapters } from './chapters.ts';

const types: { type: ReferenceType; title: string; intro?: string }[] = [
  { type: 'paper', title: 'Papers' },
  { type: 'trial', title: 'Trial records' },
  { type: 'regulator', title: 'Regulators' },
  { type: 'company', title: 'Company statements',
    intro: 'The manufacturer publishes these statements and has an interest in how readers interpret them.' },
  { type: 'registry', title: 'Identity and label records',
    intro: 'These records describe molecules and products. They cannot establish clinical effectiveness.' },
  { type: 'patent', title: 'Patents' },
];

export async function referenceLibrary() {
  const records = [...references].sort((a, b) => b.year - a.year || a.authors.localeCompare(b.authors));
  const published = (await allChapters()).filter(c => c.data.status === 'published');
  const byChapter = published.map(c => ({
    id: 'cited-in-' + c.id, slug: c.id, title: c.data.title,
    number: String(c.data.number).padStart(2, '0'),
    records: records.filter(r => c.data.sources.includes(r.id)),
  })).filter(g => g.records.length);
  const byType = types.map(g => ({
    ...g, id: 'references-' + g.type, records: records.filter(r => r.type === g.type),
  })).filter(g => g.records.length);
  const decade = (year: number) => Math.floor(year / 10) * 10;
  const byDecade = [...new Set(records.map(r => decade(r.year)))].reverse().map(start => ({
    id: 'years-' + start, title: start + 's', records: records.filter(r => decade(r.year) === start),
  }));
  const filters = [...byType, ...byChapter, ...byDecade];
  // A fragment selects exactly one slice. A direct #ref- link always reveals the full list.
  const rules = filters.map(({ id }) => {
    if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error('Invalid library fragment ' + id);
    return '#' + id + ':target ~ .library-records > li:not([data-groups~="' + id + '"]){display:none}' +
      '.library-index:has(#' + id + ':target) a[href="#' + id + '"]{color:var(--violet);font-weight:700;text-decoration:underline}';
  }).join('\n');
  return { records, byType, byChapter, byDecade, filters, rules: '@media screen {\n' + rules + '\n}' };
}
