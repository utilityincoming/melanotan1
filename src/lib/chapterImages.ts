import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { panel } from '../data/chapterArt.ts';
import { allChapters } from './chapters.ts';

export async function publishedArtPaths() {
  return (await allChapters()).filter(c => c.data.status === 'published')
    .map(c => ({ params: { slug: c.id } }));
}

export function chapterImage(width: number, height: number, quality: number): APIRoute {
  return async ({ params }) => {
    const sheet = sharp('scripts/art/chapters.webp');
    const meta = await sheet.metadata();
    const image = await sheet.extract(panel(params.slug!, meta.width, meta.height))
      .resize(width, height).greyscale().webp({ quality }).toBuffer();
    return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/webp' } });
  };
}
