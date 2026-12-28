import type { APIRoute } from 'astro';
import { site } from '../config.ts';
import { chapterPath, isoDate, visibleChapters } from '../lib/chapters.ts';

export const GET: APIRoute = async () => {
  // Only chapters have a `reviewed` date, so only they carry a lastmod.
  const pages: { path: string; lastmod?: string }[] = [
    { path: '/' },
    ...(await visibleChapters()).map((c) => ({
      path: chapterPath(c),
      lastmod: c.data.reviewed && isoDate(c.data.reviewed),
    })),
    { path: '/atlas/' },
    { path: '/timeline/' },
    { path: '/references/' },
    { path: '/about/' },
  ];
  const urls = pages
    .map(
      (p) => `  <url><loc>${site.url}${p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`,
    )
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
