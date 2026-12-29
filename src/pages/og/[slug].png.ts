import type { APIRoute } from 'astro';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { visibleChapters } from '../../lib/chapters.ts';
import { site } from '../../config.ts';

export async function getStaticPaths() {
  return (await visibleChapters()).map(({ id, data }) => ({
    params: { slug: id }, props: { title: data.title, number: data.number },
  }));
}

// One static asset per slug. Keep the cache scoped to this build.
const cards = new Map<string, Promise<Buffer>>();
const paper = '#f3f0e9';
const shade = '#25232d';
const fontfile = resolve('src/assets/archivo.ttf');

async function label(value: string, size: number, colour: string) {
  const safe = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return sharp({ text: {
    text: `<span foreground="${colour}">${safe}</span>`,
    font: `Archivo Bold ${size}`, fontfile, rgba: true,
  } }).resize({ width: 1056, withoutEnlargement: true }).png().toBuffer();
}

async function renderCard(title: string, number: number) {
  const band = await sharp({ create: { width: 1200, height: 162, channels: 3, background: shade } }).png().toBuffer();
  return sharp({ create: { width: 1200, height: 630, channels: 3, background: paper } })
    .composite([
      { input: band, top: 468, left: 0 },
      { input: await label('Chapter ' + number, 44, '#655478'), left: 72, top: 74 },
      { input: await label(title, 94, '#18181c'), left: 72, top: 229 },
      { input: await label(site.name, 48, paper), left: 72, top: 530 },
    ]).png().toBuffer();
}

export const GET: APIRoute = async ({ params, props }) => {
  const slug = params.slug!;
  const card = cards.get(slug) ?? renderCard(props.title, props.number);
  cards.set(slug, card);
  return new Response(new Uint8Array(await card), { headers: { 'Content-Type': 'image/png' } });
};
