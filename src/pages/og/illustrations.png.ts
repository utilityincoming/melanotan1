import type { APIRoute } from 'astro';
import { resolve } from 'node:path';
import sharp from 'sharp';

export const GET: APIRoute = async () => {
  const label = (value: string, size: number, color: string) => sharp({ text: {
    text: `<span foreground="${color}">${value}</span>`,
    font: `Archivo Bold ${size}`, fontfile: resolve('src/assets/archivo.ttf'), rgba: true,
  } }).png().toBuffer();
  const image = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#090909' } })
    .composite([
      { input: resolve('public/brand/figure-arc.svg'), left: 60, top: 42 },
      { input: await label('Melanotan-1   /   Illustrated index', 35, '#ff8559'), left: 65, top: 398 },
      { input: await label('A history in figures', 102, '#f9f6ef'), left: 60, top: 472 },
    ]).png().toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png' } });
};
