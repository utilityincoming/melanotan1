// Captures inspected 2026-12-29. The AusPAR capture is the report linked
// from the cited landing page. Pages 6 and 9 retain the differing dates.
export const archivedSources = [
  {
    id: 'tga-auspar-2021',
    original: 'https://www.tga.gov.au/resources/auspar/auspar-afamelanotide',
    timestamp: '20220223234224',
    document: 'https://www.tga.gov.au/sites/default/files/auspar-afamelanotide-210311.pdf',
  },
  {
    id: 'tga-decision-2020',
    original: 'https://www.tga.gov.au/resources/auspmd/scenesse',
    timestamp: '20240731190804',
  },
  {
    id: 'tga-melanotan-2025',
    original: 'https://www.tga.gov.au/news/blog/dont-risk-using-tanning-products-containing-melanotan',
    timestamp: '20261110170756',
  },
  {
    id: 'tga-mt2-alert-2026',
    original: 'https://www.tga.gov.au/safety/safety-monitoring-and-information/safety-alerts/melanotan-ii-tanning-peptide-products-found-be-inconsistently-dosed',
    timestamp: '20261216015826',
  },
];

export function archivedSource(record: { id: string; url: string }) {
  const entry = archivedSources.find(r => r.id === record.id && r.original === record.url);
  if (!entry) return;
  const t = entry.timestamp;
  return {
    url: 'https://web.archive.org/web/' + t + '/' + (entry.document ?? entry.original),
    date: [t.slice(0, 4), t.slice(4, 6), t.slice(6, 8)].join('-'),
    label: entry.document ? 'Archived report (PDF)' : 'Archived page',
  };
}
