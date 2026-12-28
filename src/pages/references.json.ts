import type { APIRoute } from 'astro';
import { site } from '../config.ts';
import { references } from '../data/references.ts';
import { publicSourceUsage } from '../lib/public-sources.ts';
import { referenceIdentifiers, referencePath } from '../lib/provenance.ts';

export const GET: APIRoute = async () => {
  const usages = await publicSourceUsage();
  return new Response(JSON.stringify({
    schemaVersion: 1,
    source: site.url + '/references/',
    description: 'Bibliography and public references; recorded checks are not medical review.',
    references: references.map((r) => ({
      ...r,
      permalink: site.url + referencePath(r.id),
      identifiers: referenceIdentifiers(r),
      referencedIn: (usages.get(r.id) ?? []).map((u) => ({ ...u, path: site.url + u.path })),
    })),
  }, null, 2) + '\n', { headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
};
