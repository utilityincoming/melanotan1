// The finished First Light covers live in public/social.png and public/og/.
// Keep the published chapter artwork in sync with its baked-in title and number.
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { parse } from 'yaml';

const mark = await readFile('dist/brand/mark.svg', 'utf8');
const inverse = await readFile('dist/brand/eclipse-light.svg', 'utf8');
const icon = (svg, size) => sharp(Buffer.from(svg), { density: 648 }).resize(size, size);

for (const size of [56, 112]) {
  await icon(mark, size).png().toFile(`dist/brand/mark-${size}.png`);
}
for (const size of [180, 192, 512]) {
  const input = await icon(inverse, Math.round(size * 2 / 3)).png().toBuffer();
  const file = size === 180 ? 'dist/apple-touch-icon.png' : `dist/brand/icon-${size}.png`;
  await sharp({ create: { width: size, height: size, channels: 3, background: '#121110' } })
    .composite([{ input }]).png().toFile(file);
}

const captions = {
  'the-signal': [1, 'The signal'],
  'the-arizona-idea': [2, 'The Arizona idea'],
  'two-substitutions': [3, 'Two substitutions'],
  'two-melanotans': [4, 'Two melanotans'],
  'a-different-patient': [5, 'A different patient'],
  'the-implant': [6, 'The implant'],
  'approval': [7, 'Approval'],
  'what-came-next': [8, 'What came next'],
  'one-name-two-worlds': [9, 'One name, two worlds'],
};
const folder = 'src/content/chapters';
for (const file of await readdir(folder)) {
  if (!/\.mdx?$/.test(file)) continue;
  const source = await readFile(folder + '/' + file, 'utf8');
  const data = parse(source.split(/^---\s*$/m)[1]);
  if (data.status !== 'published') continue;
  const slug = file.replace(/\.mdx?$/, '');
  const caption = captions[slug];
  if (!caption || caption[0] !== data.number || caption[1] !== data.title) {
    throw new Error('Update the First Light cover and caption for ' + slug);
  }
  const { width, height } = await sharp('dist/og/' + slug + '.png').metadata();
  if (width !== 1200 || height !== 630) throw new Error('Invalid cover size for ' + slug);
}
