import type { APIRoute } from 'astro';
import { insights } from '../data/insights.ts';
import { site } from '../config.ts';

export const GET: APIRoute = async () => {
  const pages = [
    { path: '/insights/', lastmod: insights.map(i => i.lastChecked).sort().at(-1) },
    ...insights.map(({ path, lastChecked }) => ({ path, lastmod: lastChecked })),
    { path: '/illustrations/', lastmod: '2026-12-29' },
    { path: '/atlas/', lastmod: '2026-12-28' },
    { path: '/glossary/', lastmod: '2026-12-28' },
    { path: '/melanotan-1-vs-afamelanotide/', lastmod: '2026-12-28' },
  ];
  const urls = pages
    .map(
      (p) => `  <url><loc>${site.url}${p.path}</loc><lastmod>${p.lastmod}</lastmod></url>`,
    )
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
