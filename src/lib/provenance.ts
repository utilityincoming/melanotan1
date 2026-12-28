import type { Reference } from '../data/references.ts';

export const referenceTypes = {
  paper: 'Paper', trial: 'Trial record', regulator: 'Regulator',
  company: 'Company statement', patent: 'Patent', registry: 'Identity / label record',
} as const;

export const referencePath = (id: string) => `/references/#ref-${id}`;

/** This is a record of access, not an assessment of strength of evidence. */
export function referenceIdentifiers(r: Reference): { scheme: string; value: string }[] {
  return [
    ...(r.doi ? [{ scheme: 'DOI', value: r.doi }] : []),
    ...(r.pmid ? [{ scheme: 'PMID', value: r.pmid }] : []),
    ...(r.type === 'trial' && /^nct\d{8}$/.test(r.id) ? [{ scheme: 'NCT', value: r.id.toUpperCase() }] : []),
  ];
}

export function citationMetadata(r: Reference, origin: string) {
  return {
    '@type': 'CreativeWork',
    '@id': origin + referencePath(r.id),
    name: r.title,
    url: r.url,
    ...(referenceIdentifiers(r).length > 0 && {
      identifier: referenceIdentifiers(r).map(({ scheme, value }) => ({
        '@type': 'PropertyValue', propertyID: scheme, value,
      })),
    }),
  };
}

export interface SourceUsage { path: string; title: string; sources: readonly string[] }

/** Only the callers' public routes are indexed. No inference from draft material. */
export function usageIndex(refs: readonly Reference[], pages: readonly SourceUsage[]) {
  const index = new Map(refs.map((r) => [r.id, [] as { path: string; title: string }[]]));
  for (const page of pages) {
    for (const id of new Set(page.sources)) {
      const usages = index.get(id);
      if (!usages || !refs.find((r) => r.id === id)?.verified) throw new Error(`Unverified or unknown public source: ${id}`);
      const path = page.path.endsWith("#sources") ? page.path.replace(/#sources$/, `#ref-${id}`) : page.path;
      if (!usages.some((u) => u.path === path)) usages.push({ path, title: page.title });
    }
  }
  return index;
}

/** Validate stable IDs and identifier syntax without implying external re-verification. */
export function registryProblems(refs: readonly Reference[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const identifiers = new Set<string>();
  for (const r of refs) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id) || ids.has(r.id)) errors.push(`Invalid or duplicate reference ID: ${r.id}`);
    ids.add(r.id);
    if (r.verified && !r.verifiedOn) errors.push(`Missing verification date: ${r.id}`);
    if (r.verifiedOn) {
      const d = new Date(r.verifiedOn);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.verifiedOn) || Number.isNaN(d.valueOf()) || d.toISOString().slice(0, 10) !== r.verifiedOn) errors.push(`Invalid verification date: ${r.id}`);
    }
    if (r.doi && !/^10\.\d{4,9}\/\S+$/i.test(r.doi)) errors.push(`Invalid DOI: ${r.id}`);
    if (r.pmid && !/^\d+$/.test(r.pmid)) errors.push(`Invalid PMID: ${r.id}`);
    if (r.type === 'trial' && (!/^nct\d{8}$/.test(r.id) || r.url !== `https://clinicaltrials.gov/study/${r.id.toUpperCase()}`)) errors.push(`Inconsistent trial identifier: ${r.id}`);
    for (const {scheme, value} of referenceIdentifiers(r)) {
      const key = `${scheme}:${value.toLowerCase()}`;
      if (identifiers.has(key)) errors.push(`Duplicate ${scheme}: ${value}`);
      identifiers.add(key);
    }
  }
  return errors;
}
