// Optional art production step. Run from the repository root after npm run build
// with Playwright and Chrome available (as in the theme delivery workflow).
// The normal build uses the reviewed PNGs and needs no browser.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const { covers } = await import(pathToFileURL(resolve('src/data/social.ts')).href);
const read = path => readFileSync(path, 'utf8');
const data = (path, type) => 'data:' + type + ';base64,' + readFileSync(path).toString('base64');
const styles = `
  @font-face { font-family: Literata; font-weight: 200 900; src: url(${data('public/fonts/roman.woff2', 'font/woff2')}); }
  @font-face { font-family: Literata; font-style: italic; font-weight: 200 900; src: url(${data('public/fonts/italic.woff2', 'font/woff2')}); }
  @font-face { font-family: Archivo; font-weight: 100 900; src: url(${data('public/fonts/archivo.woff2', 'font/woff2')}); }
  body { --night:#121110; --sun:#ff632d; --paper:#f9f6ef; margin:0; background:var(--night); color:var(--paper); }
  header, footer { position:absolute; left:64px; display:flex; align-items:center; gap:18px;
    text-transform:uppercase; font:650 23px Archivo; letter-spacing:.16em; }
  header { top:49px; }
  header svg { width:55px; height:55px; }
  footer { bottom:59px; }
  footer:before { content:''; background:var(--sun); width:58px; height:5px; }
  h1 { position:absolute; left:62px; top:49%; transform:translateY(-50%); margin:0;
    font:420 108px/1.08 Literata; letter-spacing:-.055em; white-space:nowrap; }
  h1 span { display:block; }
  h1 span + span:last-child { font-style:italic; font-weight:355; }
  aside { position:absolute; top:65px; right:45px; width:500px; height:500px; }
  img { width:100%; height:100%; object-fit:cover; border-radius:50%; box-shadow:-26px 0 var(--sun); }
  .glass img { filter:grayscale(1); box-shadow:none; }
  .glass { border-radius:50%; background:var(--sun); box-shadow:-26px 0 var(--sun); }
  .glass:after { content:''; position:absolute; inset:0; border-radius:50%; background:var(--sun); mix-blend-mode:hard-light; opacity:.67; }
  .alpha { border:1px solid #888; border-radius:50%; display:grid; place-items:center; }
  .alpha span { background:var(--sun); color:var(--night); width:440px; height:440px; border-radius:50%;
    text-align:center; font:italic 420 438px/.72 Literata; }
  .plate svg { width:560px; height:500px; margin-left:-30px; }
`;
function artwork({ art, slug }) {
  if (art === 'alpha') return '<span>α</span>';
  if (art === 'plate') {
    const svg = read('dist/' + slug + '/index.html').match(/<svg class="insight-plate"[^]*?<\/svg>/);
    if (!svg) throw new Error('Missing plate for ' + slug);
    return svg[0];
  }
  const dir = ['glass', 'sonoran'].includes(art) ? 'src/assets/' : 'dist/art/covers/';
  return '<img src="' + data(dir + art + '.webp', 'image/webp') + '">';
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.route('**/*', route => route.abort());
  for (const cover of covers) {
    await page.setContent(`<!doctype html><style>${styles}</style>
      <header>${read('public/brand/eclipse-light.svg')}Melanotan-1</header>
      <h1></h1><footer></footer><aside class="${cover.art}">${artwork(cover)}</aside>`);
    await page.evaluate(async ({ lines, section }) => {
      const title = document.querySelector('h1');
      for (const line of lines) {
        const span = document.createElement('span');
        span.textContent = line;
        title.append(span);
      }
      document.querySelector('footer').textContent = section;
      await Promise.all([...document.images].map(img => img.decode()));
      await document.fonts.ready;
      for (let size = 108; title.offsetWidth > 515; size--) {
        if (size < 46) throw new Error('Reflow title: ' + lines.join(' '));
        title.style.fontSize = size + 'px';
      }
    }, cover);
    await page.screenshot({ path: 'public/og/' + cover.slug + '.png' });
  }
} finally {
  await browser.close();
}
