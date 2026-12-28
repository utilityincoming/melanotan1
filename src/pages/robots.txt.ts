import type { APIRoute } from 'astro';
import { site } from '../config.ts';

// Crawling stays allowed before launch: a crawler has to fetch a page to see its noindex.
export const GET: APIRoute = () =>
  new Response(
    ['User-agent: *', 'Allow: /', ...(site.launched ? ['', `Sitemap: ${site.url}/sitemap.xml`] : []), ''].join('\n'),
  );
