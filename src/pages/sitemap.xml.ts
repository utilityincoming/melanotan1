import type { APIRoute } from 'astro';
import { site } from '../config.ts';
import { chapterPath, isoDate, visibleChapters } from '../lib/chapters.ts';

export const GET: APIRoute = async () => {
  const pages = [
    { path: '/', lastmod: '2026-12-29' },
    ...(await visibleChapters()).filter(c => c.data.status === 'published').map((c) => ({
      path: chapterPath(c),
      lastmod: isoDate(c.data.lastChecked!),
    })),
    { path: '/timeline/', lastmod: '2026-12-28' },
    { path: '/references/', lastmod: '2026-12-29' },
    { path: '/about/', lastmod: '2026-12-28' },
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
