import type { APIRoute } from 'astro';
import { site } from '../config.ts';

// Crawling stays allowed before launch: a crawler has to fetch a page to see its noindex.
export const GET: APIRoute = () =>
  new Response([
    'User-agent: *', 'Allow: /', '',
    `Sitemap: ${site.url}/sitemap.xml`,
    `Sitemap: ${site.url}/resources.xml`, '',
  ].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
