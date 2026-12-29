// Run after Astro copies public assets. Keep the existing social URLs stable.
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { parse } from 'yaml';

const mark = await readFile('dist/brand/mark.svg', 'utf8');
const paper = '#f3f0e9';
const ink = '#18181c';
const svg = (body, w, h) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`
);
const icon = (size, color) => sharp(Buffer.from(mark.replace(ink, color)), { density: 504 })
  .resize(size, size).png().toBuffer();

for (const size of [56, 112]) {
  await sharp(await icon(size, ink)).toFile(`dist/brand/mark-${size}.png`);
}
await sharp({ create: { width: 180, height: 180, channels: 3, background: ink } })
  .composite([{ input: await icon(136, paper) }]).png().toFile('dist/apple-touch-icon.png');

async function label(value, size, serif = false) {
  const text = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const face = serif ? 'Literata' : 'Archivo Bold';
  const fontfile = resolve('public/fonts', serif ? 'roman.woff2' : 'archivo.woff2');
  return sharp({ text: {
    text: `<span foreground="${paper}">${text}</span>`,
    font: face + ' ' + size, fontfile, rgba: true, width: 614, wrap: 'word-char'
  }}).resize({ width: 614, height: 270, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
}

async function cover(file, title, number = 0) {
  const photo = await sharp('src/assets/photos/reaching-hand.jpg')
    .resize(490, 630, { position: 'centre' }).modulate({ saturation: 0.6 }).png().toBuffer();
  const heading = await label(title, 67, true);
  const { height } = await sharp(heading).metadata();
  const progress = Array.from({ length: 9 }, (_, i) =>
    `<rect x="${i * 40}" y="0" width="32" height="6" fill="${i + 1 === number ? paper : '#766889'}"/>`
  ).join('');
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#25232d' } })
    .composite([
      { input: photo, left: 710, top: 0 },
      { input: await icon(48, paper), left: 48, top: 48 },
      { input: await label('melanotan-1', 33), left: 100, top: 56 },
      { input: heading, left: 56, top: 308 - Math.floor(height / 2) },
      { input: await label(number ? 'CHAPTER  0' + number : 'A HISTORY IN NINE CHAPTERS', 19), left: 56, top: 514 },
      { input: svg(progress, 360, 6), left: 56, top: 562 }
    ]).png().toFile(file);
}

await cover('dist/social.png', 'A history of light');
await mkdir('dist/og', { recursive: true });
const folder = 'src/content/chapters';
for (const file of await readdir(folder)) {
  if (!/\.mdx?$/.test(file)) continue;
  const source = await readFile(folder + '/' + file, 'utf8');
  const data = parse(source.split(/^---\s*$/m)[1]);
  if (data.status !== 'published') continue;
  await cover('dist/og/' + file.replace(/\.mdx?$/, '.png'), data.title, data.number);
}
