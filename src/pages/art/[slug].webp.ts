import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { panel } from '../../data/chapterArt.ts';
import { allChapters } from '../../lib/chapters.ts';

export async function getStaticPaths() {
  return (await allChapters()).filter(c => c.data.status === 'published')
    .map(c => ({ params: { slug: c.id } }));
}

export const GET: APIRoute = async ({ params }) => {
  const sheet = sharp('scripts/art/chapters.webp');
  const { width, height } = await sheet.metadata();
  const image = await sheet.extract(panel(params.slug!, width, height))
    .resize(360, 160).greyscale().webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/webp' } });
};
