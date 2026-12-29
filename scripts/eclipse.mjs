// Run after Astro copies public assets. Keep the existing social URLs stable.
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chapterArt } from '../src/data/chapterArt.ts';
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

async function label(value, size, serif = false, probe = false) {
  const text = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const face = serif ? 'Literata' : 'Archivo Bold';
  const fontfile = resolve('scripts/art', serif ? 'Literata.ttf' : 'Archivo.ttf');
  return sharp({ text: {
    text: `<span foreground="${paper}">${text}</span>`,
    font: (probe ? 'MissingFace' + (serif ? '' : ' Bold') : face) + ' ' + size, fontfile, rgba: true, width: 614, wrap: 'word-char'
  }}).resize({ width: 614, height: 270, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
}

// Pango silently substitutes a system font if a face fails to register.
for (const serif of [true, false]) {
  const sample = 'Light 07';
  const actual = await label(sample, 44, serif);
  if (actual.equals(await label(sample, 44, serif, true))) {
    throw new Error('Social card font fallback: ' + (serif ? 'Literata' : 'Archivo'));
  }
}

const sheet = sharp('scripts/art/chapters.png');
const { width, height } = await sheet.metadata();
function artwork(slug) {
  if (!slug) return sharp('src/assets/photos/reaching-hand.jpg').modulate({ saturation: 0.6 });
  const { index } = chapterArt(slug);
  // Inset all four edges to keep neighboring illustrations out of the crop.
  const w = Math.floor(width / 3);
  const h = Math.floor(height / 3);
  return sheet.clone().extract({
    left: (index % 3) * w + 5, top: Math.floor(index / 3) * h + 5,
    width: w - 10, height: h - 10
  });
}

async function cover(file, title, number = 0, slug = '') {
  const photo = await artwork(slug).resize(490, 630).png().toBuffer();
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
  await cover('dist/og/' + file.replace(/\.mdx?$/, '.png'), data.title, data.number, file.replace(/\.mdx?$/, ''));
}
