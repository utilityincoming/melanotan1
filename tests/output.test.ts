/** Checks the built site. Run `npm run build` first. */
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { it } from 'node:test';
import { clinicalEvidence, clinicalSources } from '../src/data/clinical-evidence.ts';
import { analysisStudy, costStudy, dosageGuide, pigmentStudy } from '../src/data/insights.ts';
import { site } from '../src/config.ts';
import { afamelanotide, alphaMsh, melanotanII } from '../src/data/sequences.ts';
import { readFrontmatter } from '../src/lib/guard.ts';
import { timeline } from '../src/data/timeline.ts';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
assert.ok(existsSync(dist), 'dist is missing: run npm run build first');
const read = (f: string) => readFileSync(join(dist, f), 'utf8');
const pages = globSync('**/*.html', { cwd: dist }).map(f => f.replaceAll('\\', '/'));
const chapters = globSync('src/content/chapters/*.mdx', { cwd: root }).map((f) => ({
  slug: f.replaceAll('\\', '/').split('/').pop()!.replace('.mdx', ''),
  data: readFrontmatter(readFileSync(join(root, f), 'utf8')).data,
}));

it('has nine chapters, and builds pages and sitemap entries only for published ones', () => {
  assert.deepEqual(chapters.map((c) => c.data.number).sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const sitemap = read('sitemap.xml');
  const home = read('index.html');
  for (const { slug, data } of chapters) {
    const live = data.status === 'published';
    assert.equal(existsSync(join(dist, 'chapters', slug, 'index.html')), live, slug);
    assert.equal(sitemap.includes(`/chapters/${slug}/`), live, slug);
    assert.equal(home.includes(`href="/chapters/${slug}/"`), live, slug);
    assert.ok(home.includes(String(data.title)), slug);
  }
});

it('takes sitemap lastmod from lastChecked', () => {
  for (const { slug, data } of chapters.filter((c) => c.data.status === 'published')) {
    assert.ok(read('sitemap.xml').includes(`/chapters/${slug}/</loc><lastmod>${data.lastChecked}</lastmod>`));
  }
});

it('allows crawling and excludes only unpublished pages', () => {
  for (const f of pages) {
    const expected = f === '404.html';
    assert.equal(read(f).includes('<meta name="robots" content="noindex">'), expected, f);
  }
  assert.match(read('robots.txt'), /^Allow: \/$/m);
  for (const file of ['sitemap.xml', 'resources.xml']) {
    assert.ok(read('robots.txt').includes('Sitemap: ' + site.url + '/' + file));
  }
  const xml = read('sitemap.xml');
  assert.equal(xml.match(/<url>/g)?.length, 13);
  assert.equal(xml.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)?.length, 13);
});


it('keeps indexation controls scoped to the intended resources', () => {
  const { headers } = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const robotsHeaders = headers.flatMap((rule: { source: string; headers: { key: string; value: string }[] }) =>
    rule.headers.filter((header) => header.key.toLowerCase() === 'x-robots-tag')
      .map((header) => ({ source: rule.source, value: header.value })),
  );
  assert.deepEqual(robotsHeaders, [{ source: '/references.json', value: 'noindex' }]);

  const sitemap = read('sitemap.xml');
  const resources = read('resources.xml');
  const listed = [...(sitemap + resources).matchAll(/<loc>(https:\/\/melanotan1\.com[^<]+)<\/loc>/g)]
    .map((match) => match[1]!);
  assert.equal(new Set(listed).size, listed.length, 'sitemap URLs must be unique');
  for (const path of ['/', '/timeline/', '/references/', '/about/', '/atlas/']) {
    assert.ok(listed.includes(site.url + path), path);
  }
  for (const { slug, data } of chapters) {
    assert.equal(listed.includes(site.url + '/chapters/' + slug + '/'), data.status === 'published', slug);
  }
  assert.ok(!listed.includes(site.url + '/404/'));
  assert.ok(!listed.some(url => url.endsWith('/references.json')));
});

it('gives every page one h1 and matching Open Graph and Twitter previews', () => {
  const seen = new Set<string>();
  for (const f of pages) {
    const html = read(f);
    assert.match(html, /<title>[^<]+<\/title>/, f);
    assert.match(html, /<meta name="description" content="[^"]{1,160}"/, f);
    const slug = f.replaceAll('\\', '/').match(/^chapters\/([^/]+)\//)?.[1];
    const landing = f === 'index.html' || f === '404.html';
    const image = landing ? 'social.png' : 'og/' + (slug ?? f.split('/')[0]) + '.png';
    assert.ok(html.includes(`property="og:image" content="${site.url}/${image}"`), f);
    assert.ok(html.includes(`name="twitter:image" content="${site.url}/${image}"`), f);
    const alt = html.match(/property="og:image:alt" content="([^"]+)"/)?.[1];
    assert.ok(alt && html.includes(`name="twitter:image:alt" content="${alt}"`), f);
    if (!landing) assert.ok(!alt.includes('profile against a vermilion sun'), f);
    const card = readFileSync(join(dist, image));
    if (f !== '404.html') {
      const hash = createHash('sha256').update(card).digest('hex');
      assert.ok(!seen.has(hash), 'Duplicate social image on ' + f);
      seen.add(hash);
    }
    assert.equal(card.readUInt32BE(16), 1200);
    assert.equal(card.readUInt32BE(20), 630);
    assert.equal(html.match(/<h1\b/g)?.length, 1, f);
    if (f !== '404.html') {
      const path = f.replace(/index\.html$/, '');
      assert.ok(html.includes(`<link rel="canonical" href="${site.url}/${path}">`), f);
    }
  }
});

it('keeps the missing page out of search and offers direct routes back', () => {
  const html = read('404.html');
  assert.ok(html.includes('content="noindex"'));
  assert.ok(!html.includes('rel="canonical"'));
  const main = html.split('<main id="main">')[1]!.split('</main>')[0]!;
  assert.ok(main.includes('href="/#chapters"'));
  assert.ok(main.includes('href="/timeline/"'));
});

it('loads the stable external theme and names every table column', () => {
  const css = read('theme.css');
  const version = createHash('sha256').update(css).digest('hex').slice(0, 16);
  for (const marker of ['Literata Variable', 'Archivo Variable', '.opening-visual', '.site-header', '.slat']) {
    assert.ok(css.includes(marker), marker);
  }
  for (const page of pages) {
    const html = read(page);
    const links = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(m => m[0]);
    assert.equal(links.filter(link => link.includes(`href="/theme.css?v=${version}"`)).length, 1, page);
    for (const link of links) {
      const file = link.match(/href="\/([^"]+)"/)?.[1]?.split('?')[0];
      assert.ok(file && existsSync(join(dist, file)), page + ' ' + link);
    }
    for (const [table] of html.matchAll(/<table\b[^]*?<\/table>/g)) {
      const headers = [...table.matchAll(/<th\b[^>]*>([^]*?)<\/th>/g)];
      assert.ok(headers.length && headers.every(m => m[1]!.replace(/<[^>]+>/g, '').trim()), page);
      const columns = headers.filter(m => !m[0].includes('scope="row"')).length;
      assert.ok(columns > 0, page);
      for (const [row] of table.matchAll(/<tr\b[^]*?<\/tr>/g)) {
        assert.equal(row.match(/<t[hd]\b/g)?.length, columns, page);
      }
    }
  }
});

it('ships one script, the analytics loader, and nothing inline or third-party', () => {
  const scripts = globSync('**/*.js', { cwd: dist }).map(f => f.replaceAll('\\', '/'));
  assert.equal(scripts.length, 1, scripts.join(', '));
  assert.ok(read(scripts[0]!).includes('@vercel/analytics'));
  for (const f of pages) {
    const html = read(f);
    assert.doesNotMatch(html, /data-cf-beacon|cloudflareinsights\.com/i, f);
    const tags = [...html.matchAll(/<script[^>]*>/g)].map((m) => m[0]);
    const loaders = tags.filter((t) => t !== '<script type="application/ld+json">');
    assert.deepEqual(loaders, [`<script type="module" src="/${scripts[0]}">`], f);
    assert.doesNotMatch(html, /<style|\sstyle="/, f);
    assert.doesNotMatch(html, /<(?:link rel="stylesheet"|img|script)[^>]*(?:href|src)="https?:/, f);
  }
  for (const f of globSync('**/*.css', { cwd: dist })) assert.doesNotMatch(read(f), /url\(["']?(?:data:|https?:)/, f);
});

it('has a CSP that lets the analytics run and allows no other origin or inline code', () => {
  const { headers } = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const csp: string = headers[0].headers.find(
    (h: { key: string }) => h.key === 'Content-Security-Policy',
  ).value;
  const rules = new Map(csp.split('; ').map((d) => [d.split(' ')[0]!, d.split(' ').slice(1).join(' ')]));
  assert.equal(rules.get('default-src'), "'none'");
  assert.equal(rules.get('script-src'), "'self'");
  assert.equal(rules.get('connect-src'), "'self'");
  assert.doesNotMatch(csp, /unsafe|https?:|\*/);
});

it('marks chapters up as Article, with no medical schema and no invented author', () => {
  const html = read('chapters/two-substitutions/index.html');
  const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1]!);
  assert.equal(data['@type'], 'Article');
  assert.equal('author' in data, Boolean(site.author));
  for (const f of pages) assert.doesNotMatch(read(f), /"(?:Drug|MedicalWebPage)"/, f);
});

it('draws both sequences correctly, differing at positions 4 and 7 only', () => {
  const split = (s: string) => s.split(' ');
  assert.deepEqual([...alphaMsh], split('Ser Tyr Ser Met Glu His Phe Arg Trp Gly Lys Pro Val'));
  assert.deepEqual([...afamelanotide], split('Ser Tyr Ser Nle Glu His D-Phe Arg Trp Gly Lys Pro Val'));
  const html = read('chapters/two-substitutions/index.html');
  const drawn = [...html.matchAll(/<text class="aa"[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(drawn, alphaMsh.flatMap((r, i) => [r, afamelanotide[i]]));
});

it('uses the First Light identity and a residue index derived from the two sequences', () => {
  const home = read('index.html');
  assert.ok(read('atlas/index.html').includes('/brand/horizon.svg'));
  assert.ok(!home.includes('/brand/horizon.svg'));
  assert.ok(home.includes('<h1>Melanotan-1</h1>'));
  assert.match(home, /class="begin" href="\/chapters\/the-signal\/"/);
  assert.ok(!home.includes('glass-strand'));
  const glass = read('atlas/index.html').match(/<img [^>]*class="glass-strand"[^>]*>/)?.[0];
  assert.ok(glass && /\salt(?:="")?(?=\s|>)/.test(glass) && glass.includes('srcset='));
  const chronology = read('timeline/index.html');
  for (const id of ['two-substitutions', 'tanning-patent', 'eu-authorization', 'us-approval']) {
    assert.ok(chronology.includes(`id="pick-${id}"`));
    assert.ok(chronology.includes(`href="#event-${id}"`));
  }
  for (const size of [192, 512]) {
    const png = readFileSync(join(dist, 'brand/icon-' + size + '.png'));
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  assert.match(home, /href="\/#chapters"/);
  const front = home.match(/<figure class="frontispiece">[^]*?<\/figure>/)?.[0];
  assert.ok(front && front.includes('fetchpriority="high"') && front.includes('srcset='));
  const variants = [...front.matchAll(/\/_astro\/[^\s",]+\.webp/g)];
  assert.ok(variants.length >= 3);
  for (const [file] of variants) assert.ok(readFileSync(join(dist, file)).length <= 120_000, file);
  for (const { slug, data } of chapters) {
    if (data.status !== 'published') continue;
    const thumbnail = 'art/' + slug + '.webp';
    assert.ok(home.includes('src="/' + thumbnail + '"'));
    assert.ok(readFileSync(join(dist, thumbnail)).length < 40_000);
  }
  assert.ok(read('chapters/the-arizona-idea/index.html').includes('class="desert-print"'));
  const photo = read('chapters/a-different-patient/index.html').match(/<figure class="photograph">[^]*?<\/figure>/)?.[0];
  assert.ok(photo);
  assert.equal(photo.match(/media="\(prefers-color-scheme: dark\)"/g)?.length, 3);
  assert.match(photo, /<picture>.*image\/avif.*image\/webp.*<img [^>]*alt="[^"]+"[^>]*loading="lazy"/s);
  assert.ok(photo.includes('Mika Wegelius') && photo.includes('Unsplash License'));
  for (const [, file] of photo.matchAll(/(?:src|srcset)="\/([^"]+)"/g)) {
    assert.ok(readFileSync(join(dist, file!)).length <= 120_000, file);
  }
  assert.ok(existsSync(join(dist, 'brand/horizon.svg')));
  assert.equal(read('brand/mark.svg'), read('favicon.svg'));
  const path = read('favicon.svg').match(/ d="([^"]+)"/)?.[1];
  assert.ok(path && read('brand/eclipse-light.svg').includes(path));
  assert.ok(home.includes(path));
  assert.match(home, /href="\/brand\/eclipse-light.svg"[^>]*prefers-color-scheme: dark/);
  assert.equal(readFileSync(join(dist, 'apple-touch-icon.png')).readUInt32BE(16), 180);
  for (const width of [56, 112]) {
    const png = readFileSync(join(dist, 'brand/mark-' + width + '.png'));
    assert.equal(png.readUInt32BE(16), width);
    assert.equal(png.readUInt32BE(20), width);
  }
  assert.equal(home.match(/class="residue(?: changed)?"/g)?.length, 13);
  const changed = [...home.matchAll(/class="residue changed" aria-label="Position (\d+), substituted"/g)]
    .map((m) => Number(m[1]));
  assert.deepEqual(changed, [4, 7]);
  for (const f of pages) assert.ok(read(f).includes('class="wordmark"'), f);
  const social = readFileSync(join(dist, 'social.png'));
  assert.equal(social.readUInt32BE(16), 1200);
  assert.equal(social.readUInt32BE(20), 630);
});

it('keeps plate names and molecular labels tied to their diagrams', () => {
  const topology = read('chapters/two-melanotans/index.html');
  const labels = (id: string) => {
    const svg = topology.match(new RegExp('<svg[^>]*aria-labelledby="' + id + '-title ' + id + '-desc"[^]*?</svg>'))?.[0];
    assert.ok(svg, id);
    return [...svg.matchAll(/<text\b[^>]*>([^<]+)<\/text>/g)].map(m => m[1]);
  };
  assert.deepEqual(labels('linear'), ['Nle 4', 'D-Phe 7']);
  assert.deepEqual(labels('ring'), melanotanII);
  for (const page of pages) {
    for (const [figure, id] of read(page).matchAll(/<figure class="plate\b[^"]*" id="([^"]+)"[^]*?<\/figure>/g)) {
      assert.ok(figure.includes(`aria-labelledby="${id}-heading"`), page);
      assert.ok(figure.includes(`id="${id}-heading"`), page);
    }
  }
});

it('renders source-linked evidence figures', () => {
  const fixtures = [
    { slug: 'the-signal', id: 'pigment-pathway', labels: ['UV-induced DNA damage', 'MC1R', 'Eumelanin'], refs: ['cui-2007', 'yardman-frank-2021'] },
    { slug: 'two-substitutions', id: 'sequence-comparison', labels: ['Met', 'Nle', 'D-Phe'], refs: ['todorovic-2016', 'fda-label-2019'] },
    { slug: 'two-melanotans', id: 'melanotan-topology', labels: ['13 residues', '7 residues', 'Asp–Lys side-chain link', 'not to scale'], refs: ['fda-label-2019', 'al-obeidi-1989', 'dorr-1996'] },
    { slug: 'approval', id: 'epp-trial-comparison', labels: ['69.4 hours', '40.8 hours', '64.1 and 40.5 hours', 'judged unreliable'], refs: ['langendonk-2015', 'fda-label-2019', 'ema-assessment-2014'] },
    { slug: 'what-came-next', id: 'cuv105-comparison', labels: ['16.9 %', '14.0 %', 'not statistically significant', 'Company statement'], refs: ['clinuvel-cuv105-2026', 'nct06109649'] },
  ];
  for (const { slug, id, labels, refs } of fixtures) {
    const html = read(`chapters/${slug}/index.html`);
    const figure = html.match(new RegExp(`<figure[^>]*id="${id}"[^>]*>([\\s\\S]*?)</figure>`))?.[1];
    assert.ok(figure, id);
    const chapter = chapters.find(c => c.slug === slug)!;
    assert.ok(figure.includes('Plate ' + chapter.data.number + '.1'), id);
    assert.ok(figure.includes('class="plate-head"'), id);
    for (const label of labels) assert.ok(figure.includes(label), `${id}: ${label}`);
    for (const ref of refs) assert.ok(figure.includes(`href="#ref-${ref}"`), `${id}: ${ref}`);
  }
});

it('lets readers enter three parts and find every chapter in reading order', () => {
  const home = read('index.html');
  const nav = home.split('<nav class="part-nav"')[1]!.split('</nav>')[0]!;
  const parts = [...home.matchAll(/<section class="story-part" aria-labelledby="([^"]+)">([^]*?)<\/section>/g)];
  const ids = parts.map(m => m[1]);
  assert.deepEqual(ids, ['discovery', 'turning-point', 'approval']);
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), ids);
  const ordered = [...chapters].sort((a, b) => Number(a.data.number) - Number(b.data.number));
  parts.forEach(([, id, content], index) => {
    assert.ok(content!.includes('id="' + id + '"'));
    const expected = ordered.slice(index * 3, index * 3 + 3).filter(c => c.data.status === 'published');
    assert.deepEqual([...content!.matchAll(/href="\/chapters\/([^/]+)\/"/g)].map(m => m[1]), expected.map(c => c.slug));
    for (const { slug } of expected) {
      assert.ok(content!.includes('aria-describedby="intro-' + slug + '"'));
      assert.ok(content!.includes('<p id="intro-' + slug + '">'));
    }
  });
});

it('completes all nine chapter pages', () => {
  assert.deepEqual(chapters.filter(c => c.data.status === 'published').map(c => c.data.number).sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const home = read('index.html');
  assert.ok(home.includes('9 published'));
  assert.equal(home.match(/class="slat"/g)?.length, chapters.length);
  assert.ok(!home.includes('class="status">Published'));
  const counts = [...home.matchAll(/class="source-count">(\d+) sources?/g)].map(m => Number(m[1]));
  assert.deepEqual(counts, chapters.sort((a, b) => Number(a.data.number) - Number(b.data.number))
    .filter(c => c.data.status === 'published').map(c => (c.data.sources as string[]).length));
  const timeline = read('timeline/index.html');
  const events = ['melanotan-ii', 'tanning-trial', 'mt2-pilot', 'implant-development', 'first-epp-study', 'epp-pilot', 'fda-import-alert', 'tga-tanning-warning', 'tga-mt2-testing'];
  const positions = events.map(id => timeline.indexOf(`id="event-${id}"`));
  assert.ok(positions.every((pos, i) => pos >= 0 && (i === 0 || pos > positions[i - 1]!)));
});

it('rejects repeated chapter metadata and verifies stable, chronological timeline events', () => {
  for (const { slug } of chapters) {
    const source = readFileSync(join(root, 'src/content/chapters', slug + '.mdx'), 'utf8');
    assert.equal((source.match(/^status: (published|draft)$/gm) ?? []).length, 1, slug);
    assert.equal((source.match(/^sources:$/gm) ?? []).length, 1, slug);
  }
  assert.equal(new Set(timeline.map(e => e.id)).size, timeline.length);
  for (const [index, event] of timeline.entries()) {
    assert.ok(index === 0 || event.date >= timeline[index - 1]!.date, event.id);
    assert.ok(read('timeline/index.html').includes(`id="event-${event.id}"`), event.id);
  }
});

it('gives each published chapter two illustrated views with chapter-local citations', () => {
  for (const { slug, data } of chapters.filter(c => c.data.status === 'published')) {
    const html = read('chapters/' + slug + '/index.html');
    const notes = html.split('id="visual-note"');
    assert.equal(notes.length, 2, slug);
    const body = notes[1]!.split('</fieldset>')[0]!;
    const figures = [...body.matchAll(/<figure\b[^>]*>([^]*?)<\/figure>/g)];
    assert.equal(figures.length, 2, slug);
    for (const [i, match] of figures.entries()) {
      const view = match[1]!;
      assert.ok(body.includes('aria-describedby="reading-' + i + '"'), slug);
      assert.ok(view.includes('id="reading-' + i + '"'), slug);
      assert.ok(view.includes('<svg') && view.includes('<figcaption'), slug);
      const refs = [...view.matchAll(/href="#ref-([^"]+)"/g)];
      assert.ok(refs.length, slug);
      for (const [, id] of refs) assert.ok((data.sources as string[]).includes(id!), slug);
    }
    if (['two-substitutions', 'two-melanotans'].includes(slug)) {
      assert.ok(body.includes('href="/atlas/#'), slug);
    }
  }
});

it('pairs each illustration with its chapter, caption sources and return link', () => {
  const html = read('illustrations/index.html');
  assert.ok(read('resources.xml').includes(site.url + '/illustrations/</loc>'));
  assert.ok(read('index.html').split('<main')[1]!.split('</main>')[0]!.includes('href="/illustrations/"'));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  const records = [...html.matchAll(/<fieldset\b[^>]*id="(figure-[^"]+)"[^>]*>([^]*?)<\/fieldset>/g)];
  const published = chapters.filter(c => c.data.status === 'published').sort((a,b) => Number(a.data.number) - Number(b.data.number));
  assert.equal(records.length, published.length);
  for (const [i, { slug, data }] of published.entries()) {
    const [, id, group] = records[i]!;
    const path = '/chapters/' + slug + '/';
    const chapter = read(path.slice(1) + 'index.html');
    assert.ok(chapter.includes('href="/illustrations/#' + id + '"'), slug);
    assert.ok(chapter.includes('href="#visual-note"'), slug);
    assert.ok(html.includes('href="' + path + '#visual-note"'), slug);
    const views = [...group!.matchAll(/<figcaption\b[^>]*>([^]*?)<\/figcaption>/g)];
    assert.equal(views.length, 2, slug);
    for (const [, caption] of views) {
      const links = [...caption!.matchAll(/<a href="([^"]+)"[^>]*>(\d+)<\/a>/g)];
      assert.ok(links.length, slug);
      for (const [, href, n] of links) {
        const source = (data.sources as string[])[Number(n) - 1];
        assert.ok(source, slug);
        assert.equal(href, path + '#ref-' + source);
        assert.ok(chapter.includes('id="ref-' + source + '"'));
      }
    }
  }
});

it('links chapter contents and navigates between published chapters, skipping drafts', () => {
  const published = chapters.filter((c) => c.data.status === 'published').sort((a, b) => Number(a.data.number) - Number(b.data.number));
  for (const [i, c] of published.entries()) {
    const html = read(`chapters/${c.slug}/index.html`);
    assert.ok(html.includes('href="/" aria-current="location"'), c.slug);
    const contents = html.match(/<nav class="chapter-contents"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(contents, c.slug);
    assert.match(contents, /href="\/#chapters">All chapters<\/a>/);
    const mobile = contents.match(/<details class="contents-mobile">\s*<summary>In this chapter<\/summary>\s*(<ul>[^]*?<\/ul>)/)?.[1];
    const rail = contents.match(/<div class="contents-rail">[^]*?(<ul>[^]*?<\/ul>)/)?.[1];
    assert.ok(mobile, c.slug);
    assert.equal(mobile, rail, c.slug);
    const headings = [...html.matchAll(/<h2 id="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual([...mobile.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), headings, c.slug);
    assert.ok(mobile.includes(`href="#sources">Sources (${(c.data.sources as string[]).length})`), c.slug);
    const cover = 'art/covers/' + c.slug + '.webp';
    const art = readFileSync(join(dist, cover));
    assert.ok(art.length < 60_000, cover);
    assert.match(html, new RegExp('<img src="/' + cover + '"[^>]*fetchpriority="high"'), c.slug);
    const map = html.split('<details class="story-map">')[1]!.split('</details>')[0]!;
    assert.ok(map.includes('aria-current="page"'));
    assert.deepEqual([...map.matchAll(/href="\/chapters\/([^/]+)\/"/g)].map(m => m[1]),
      published.filter(entry => entry.slug !== c.slug).map(entry => entry.slug));
    assert.ok(html.includes('class="companion" href="/'), c.slug);
    assert.equal(html.includes('class="last-light"'), c.slug === 'one-name-two-worlds');
    assert.ok(html.includes('class="chapter-deck"'), c.slug);
    assert.ok(html.includes('class="chapter-position"'), c.slug);
    assert.ok(html.includes('href="#continue"'), c.slug);
    assert.ok(html.indexOf('id="continue"') < html.indexOf('id="sources"'), c.slug);
    const previous = published[i - 1];
    const next = published[i + 1];
    assert.equal(html.includes('rel="prev"'), Boolean(previous));
    assert.equal(html.includes('rel="next"'), Boolean(next));
    if (previous) assert.ok(html.includes(`href="/chapters/${previous.slug}/" rel="prev"`), c.slug);
    if (next) assert.ok(html.includes(`href="/chapters/${next.slug}/" rel="next"`), c.slug);
    if (next) assert.ok(html.includes(`src="/art/${next.slug}.webp"`), c.slug);
    else assert.ok(html.includes('href="/#chapters" class="next-cover end-cover"'), c.slug);
    assert.ok(html.includes('class="source-kind"'), c.slug);
  }
});

it('exposes a source-linked molecular atlas without changing chapter publication or launch gates', () => {
  const html = read('atlas/index.html');
  assert.ok(read('resources.xml').includes(`${site.url}/atlas/</loc>`));
  assert.ok(read('index.html').includes('href="/atlas/"'));
  assert.ok(html.includes('href="/atlas/" aria-current="page"'));
  assert.deepEqual([...html.matchAll(/<text class="aa"[^>]*>([^<]+)</g)].map((m) => m[1]),
    alphaMsh.flatMap((r, i) => [r, afamelanotide[i]]));
  for (const id of ['sequence-comparison','substitution-detail','light-mechanisms','sources']) {
    assert.ok(html.includes(`href="#${id}"`), id);
    assert.ok(html.includes(`id="${id}"`), id);
  }
  for (const id of ['todorovic-2016','fda-label-2019','sawyer-1980','langendonk-2015','cui-2007','yardman-frank-2021']) {
    assert.ok(html.includes(`href="#ref-${id}"`), id);
    assert.ok(html.includes(`id="ref-${id}"`), id);
  }
  for (const term of ['–CH₂–CH₂–S–CH₃','–CH₂–CH₂–CH₂–CH₃','L-phenylalanine','D-phenylalanine','400–410 nm','not an absorption or action spectrum','not the intact peptide']) {
    assert.ok(html.includes(term), term);
  }
  for (const {slug} of chapters.filter((c) => c.data.status === 'draft')) {
    assert.ok(!html.includes(`href="/chapters/${slug}/"`), slug);
  }
  const band = /<rect x="([^"]+)" y="33" width="([^"]+)" height="38" class="spectrum-focus"/.exec(html);
  assert.ok(band);
  assert.equal(Number(band[1]), 240);
  assert.ok(Math.abs(Number(band[2]) - 21.4) < 0.000001);
});

it('indexes each reference once by year, type and every citing chapter', () => {
  const html = read('references/index.html');
  const css = read('library-filters.css');
  const data = JSON.parse(read('references.json')).references as {
    id: string; type: string; year: number; referencedIn: { path: string }[];
  }[];
  const rows = [...html.matchAll(/<li id="ref-([^"]+)" data-groups="([^"]+)"/g)];
  assert.equal(rows.length, data.length);
  assert.equal(new Set(rows.map(m => m[1])).size, data.length);
  let lastYear = Infinity;
  const counts = new Map<string, number>();
  for (const [, id, tags] of rows) {
    const record = data.find(r => r.id === id)!;
    assert.ok(record.year <= lastYear);
    lastYear = record.year;
    const chapters = record.referencedIn.flatMap(u => {
      const slug = new URL(u.path).pathname.match(/^\/chapters\/([^/]+)\//)?.[1];
      return slug ? ['cited-in-' + slug] : [];
    });
    const expected = ['references-' + record.type, 'years-' + Math.floor(record.year / 10) * 10, ...chapters];
    assert.deepEqual(tags!.split(' ').sort(), expected.sort(), id);
    for (const tag of expected) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  for (const [tag, count] of counts) {
    assert.ok(html.includes('href="#' + tag + '"'), tag);
    assert.ok(html.split('id="' + tag + '"')[1]!.split('</h3>')[0]!.includes('(' + count + ')'));
    assert.ok(css.includes('#' + tag + ':target ~ .library-records'), tag);
  }
});

it('publishes bidirectional source provenance and only public usage paths', () => {
  const data = JSON.parse(read('references.json'));
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.source, site.url + '/references/');
  const refs = data.references as { id: string; url: string; verified: boolean; verifiedOn?: string; permalink: string; identifiers: {scheme: string; value: string}[]; referencedIn: {path: string; title: string}[] }[];
  const index = read('references/index.html');
  assert.equal(new Set(refs.map((r) => r.id)).size, refs.length);
  for (const r of refs) {
    assert.equal(r.permalink, site.url + '/references/#ref-' + r.id);
    assert.ok(index.includes(`id="ref-${r.id}"`));
    const pmid = r.identifiers.find(i => i.scheme === 'PMID')?.value;
    if (pmid && r.verified) {
      const entry = index.split('id="ref-' + r.id + '"')[1].split('</li>')[0];
      const link = 'href="https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/"';
      assert.equal(entry.split(link).length - 1, 1, r.id);
      assert.ok(entry.includes('href="' + r.url + '"'), r.id);
    }
    if (!r.verified) assert.deepEqual(r.referencedIn, []);
    else assert.match(r.verifiedOn ?? '', /^\d{4}-\d{2}-\d{2}$/);
    for (const use of r.referencedIn) {
      const url = new URL(use.path);
      assert.equal(url.origin, site.url);
      const html = read(url.pathname.slice(1) + 'index.html');
      if (url.hash) assert.ok(html.includes(`id="${url.hash.slice(1)}"`), use.path);
      assert.ok(index.includes(`href="${url.pathname}${url.hash}"`), use.path);
    }
  }
  const tga = refs.find((r) => r.id === 'tga-decision-2020')!;
  assert.ok(tga.verified);
  assert.deepEqual(tga.referencedIn.map((u) => u.path), [
    site.url + '/chapters/approval/#ref-tga-decision-2020',
    site.url + '/chapters/one-name-two-worlds/#ref-tga-decision-2020',
    site.url + '/timeline/#event-australia-approval',
  ]);
  assert.ok(read('chapters/approval/index.html').includes('22 October 2020 (decision)'));
  assert.ok(read('timeline/index.html').includes('18 November 2020'));
  assert.ok(index.includes('href="/references.json"'));
  assert.ok(!read('sitemap.xml').includes('references.json'));
  const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  assert.ok(vercel.headers.some((h: {source:string;headers:{key:string;value:string}[]}) =>
    h.source === '/references.json' && h.headers.some((x) => x.key === 'X-Robots-Tag' && x.value === 'noindex')));
});

it('adds stable citation metadata and distinct substance identity without clinical schema', () => {
  const parse = (path: string) => JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(read(path))![1]!);
  assert.equal(parse('index.html')['@id'], site.url + '/#website');
  const atlas = parse('atlas/index.html');
  assert.equal(atlas['@type'], 'WebPage');
  for (const id of ['pubchem-afamelanotide','dailymed-scenesse-2026','fda-unii-afamelanotide-acetate']) {
    assert.ok(atlas.citation.some((r: {'@id': string}) => r['@id'] === site.url + '/references/#ref-' + id));
  }
  const html = read('atlas/index.html');
  for (const value of ['16197727','QW68W3J66U','1XCC161YKC','do not imply approval']) assert.ok(html.includes(value));
  for (const c of chapters.filter((c) => c.data.status === 'published')) {
    const article = parse(`chapters/${c.slug}/index.html`);
    assert.equal(article['@type'], 'Article');
    assert.equal(article.publisher.name, site.name);
    assert.equal(article.publisher['@type'], 'Organization');
    assert.equal(article.mainEntityOfPage.breadcrumb['@type'], 'BreadcrumbList');
    assert.deepEqual(article.mainEntityOfPage.breadcrumb.itemListElement, [
      { '@type': 'ListItem', position: 1, name: 'Home', item: site.url + '/' },
      { '@type': 'ListItem', position: 2, name: 'Chapter ' + c.data.number, item: article.url },
    ]);
    assert.equal(article['@id'], site.url + '/chapters/' + c.slug + '/#article');
    assert.deepEqual(article.citation.map((r: {'@id':string}) => r['@id']),
      (c.data.sources as string[]).map((id) => site.url + '/references/#ref-' + id));
    assert.equal(article.isPartOf['@id'], site.url + '/#website');
  }
});

it('records the Canadian monograph and Australian date discrepancy without substituting sponsor claims', () => {
  const approval = read('chapters/approval/index.html');
  const timeline = read('timeline/index.html');
  assert.ok(approval.includes('26 October'));
  assert.ok(approval.includes('href="#ref-tga-auspar-2021"'));
  assert.ok(approval.includes('href="#ref-health-canada-monograph-2026"'));
  assert.ok(approval.includes('The monograph takes precedence here.'));
  assert.ok(timeline.includes('26 October'));
  const data = JSON.parse(read('references.json'));
  for (const id of ['health-canada-monograph-2026', 'tga-auspar-2021', 'mhra-scenesse-list-2026', 'israel-health-basket-2021']) {
    const record = data.references.find((r: { id: string }) => r.id === id);
    assert.ok(record.verified && record.referencedIn.some((u: { path: string }) => u.path.includes('/chapters/approval/')), id);
  }
  assert.ok(!data.references.find((r: { id: string }) => r.id === 'fda-snapshot').verified);
});

it('ships variable faces with swap and a single Latin plus alpha subset per style', () => {
  const css = globSync('**/*.css', { cwd: dist }).map(read).join('');
  const faces = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(faces.length, 3);
  for (const face of faces) assert.match(face, /font-display:\s*swap/);
  assert.doesNotMatch(css, /greek[^)]*\.woff/i);
});

it('connects the guide indexes, evidence categories and footer to their destinations', () => {
  const glossary = read('glossary/index.html');
  const about = read('about/index.html');
  for (const [, id] of glossary.matchAll(/<dt id="([^"]+)"/g)) {
    assert.ok(glossary.includes('href="#' + id + '"'), id);
  }
  assert.equal(glossary.match(/class="guide-context"/g)?.length, 10);
  for (const kind of ['paper', 'trial', 'regulator', 'company', 'registry', 'patent']) {
    assert.ok(about.includes('href="/references/#references-' + kind + '"'), kind);
  }
  for (const f of pages) {
    const html = read(f);
    const footer = html.split('<footer class="site-footer">')[1]?.split('</footer>')[0];
    assert.ok(footer, f);
    for (const path of ['#top', '/glossary/', '/insights/', '/about/#corrections', '/about/#medical']) {
      assert.ok(footer.includes('href="' + path + '"'), f + ' ' + path);
    }
  }
});

it('defines ten glossary terms and links each at most once per chapter', () => {
  assert.equal(read('glossary/index.html').match(/<dt id=/g)?.length, 10);
  for (const { slug, data } of chapters) {
    if (data.status !== 'published') continue;
    const links = read('chapters/' + slug + '/index.html').match(/href="\/glossary\/#[^"]+"/g) ?? [];
    assert.ok(links.length > 0);
    assert.equal(new Set(links).size, links.length, slug);
  }
});

it('publishes one canonical comparison with traceable answers and incoming links', () => {
  const path = '/melanotan-1-vs-afamelanotide/';
  const html = read(path.slice(1) + 'index.html');
  assert.doesNotMatch(html, /draft|noindex/i);
  assert.ok(read('resources.xml').includes(site.url + path + '</loc><lastmod>'));
  for (const page of ['', 'atlas/', 'glossary/', 'references/', 'chapters/one-name-two-worlds/']) {
    assert.ok(read(page + 'index.html').includes('href="' + path), page);
  }
  const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1]!);
  assert.equal(data.url, site.url + path);
  const citations = [...new Set([...html.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
  assert.equal(citations.length, 5);
  assert.deepEqual(data.citation.map((r: { '@id': string }) => r['@id']),
    citations.map(id => site.url + '/references/#ref-' + id));
  const answers = [...html.matchAll(/<dd>([^]*?)<\/dd>/g)];
  assert.equal(answers.length, 4);
  for (const [, answer] of answers) assert.ok(answer!.includes('class="cite"'));
  assert.ok(html.indexOf('<table') > html.indexOf('</dl>'));
  assert.ok(html.includes('<figure class="name-path">'));
});

it('connects three molecular milestones to dated records and keeps residue counts intact', () => {
  const html = read('timeline/index.html');
  const strip = html.split('aria-label="Molecular milestones"')[1]!.split('</nav>')[0]!;
  for (const [id, count] of [['alpha-msh-structure', 13], ['two-substitutions', 13], ['melanotan-ii', 7]] as const) {
    const link = strip.split('href="#event-' + id + '"')[1]!.split('</a>')[0]!;
    assert.ok(link.includes(timeline.find(e => e.id === id)!.date.slice(0, 4)));
    assert.equal(link.match(/<(circle|polygon) /g)?.length, count);
  }
  assert.equal(strip.match(/<polygon /g)?.length, 2);
  for (const file of ['atlas', 'chapters/two-substitutions']) {
    const key = read(file + '/index.html').split('class="change-key"')[1]!.split('</dl>')[0]!;
    assert.deepEqual(key.match(/Position [0-9]+/g), ['Position 4', 'Position 7']);
  }
});

it('sets one cited sentence apart in chapters 5, 7 and 9 only', () => {
  for (const { slug, data } of chapters) {
    const quotes = [...read('chapters/' + slug + '/index.html').matchAll(/<figure class="pullquote"[^>]*>([^]*?)<\/figure>/g)];
    assert.equal(quotes.length, [5, 7, 9].includes(Number(data.number)) ? 1 : 0, slug);
    for (const [, quote] of quotes) {
      assert.match(quote!, /<blockquote[^>]*>\s*<p[^>]*>[^<]+<sup class="cite"><a href="#ref-/);
    }
  }
});

it('gives each published chapter a distinct illustration and accessible description', async () => {
  const images = new Set<string>();
  const descriptions = new Set<string>();
  for (const { slug, data } of chapters) {
    if (data.status !== 'published') continue;
    const html = read('chapters/' + slug + '/index.html');
    const alt = html.match(/property="og:image:alt" content="[^"]*AI-generated illustration of ([^"]+)"/)?.[1];
    assert.ok(alt && !descriptions.has(alt), slug);
    descriptions.add(alt);
    // Compare the artwork alone, excluding all type and chapter numbering.
    const pixels = await sharp(join(dist, 'og', slug + '.png'))
      .extract({ left: 710, top: 0, width: 490, height: 630 })
      .resize(16, 16).greyscale().raw().toBuffer();
    const signature = pixels.toString('hex');
    assert.ok(!images.has(signature), slug);
    images.add(signature);
  }
});

it('keeps first-use order, title punctuation and page metadata intact', () => {
  const first = read('chapters/the-signal/index.html');
  const ids = [...new Set([...first.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
  assert.deepEqual(ids, chapters.find(c => c.slug === 'the-signal')!.data.sources);
  const last = read('chapters/one-name-two-worlds/index.html');
  assert.doesNotMatch(last, /(?:U\.S\.|jabs’\?)<\/a>\./);
  const home = read('index.html');
  assert.ok(home.includes('name="description" content="' + site.description + '"'));
  assert.ok(home.includes('property="og:image:alt" content="Melanotan-1. A history of light. AI-generated profile against a vermilion sun."'));
  assert.match(read('chapters/what-came-next/index.html'), /class="bar-value" width="14"/);
  const about = read('about/index.html').split('id="corrections"')[1]!.split('<h2')[0]!;
  assert.ok(about.includes('href="' + site.corrections + '"'));
  assert.ok(home.split('<footer')[1]!.includes('href="' + site.corrections + '"'));
  const medical = read('about/index.html').split('id="medical"')[1]!;
  assert.match(medical, /has not had an independent medical review/);
  assert.match(home.split('<footer')[1]!, /href="\/about\/#medical">has not had an independent medical review/);
  const form = new URL(site.corrections).searchParams.get('template')!;
  assert.ok(existsSync('.github/ISSUE_TEMPLATE/' + form), 'the corrections link names a missing issue form');
});

it('connects each explorer row to a verified record and its published uses', () => {
  const html = read('references/index.html');
  const section = html.split('id="evidence"')[1].split('</section>')[0];
  assert.ok(read('atlas/index.html').includes('href="/references/#evidence"'));
  assert.equal(section.match(/<summary\b/g)?.length, 4);
  const refs = JSON.parse(read('references.json')).references as {
    id: string; type: string; verified: boolean; referencedIn: { path: string }[];
  }[];
  const seen = new Set<string>();
  for (const row of section.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)) {
    const [record, ...uses] = [...row[1].split('<aside')[0].matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    const id = record.split('/references/#ref-')[1];
    const ref = refs.find(r => r.id === id);
    assert.ok(ref?.verified && !seen.has(id) && uses.length, id);
    seen.add(id);
    for (const path of uses) assert.ok(ref.referencedIn.some(u => u.path === site.url + path), path);
  }
  assert.equal(seen.size, 22);
  for (const r of refs.filter(r => r.type === 'trial' && r.referencedIn.length)) assert.ok(seen.has(r.id));
});

it('keeps the EPP study designs, published medians and regulatory notes together', () => {
  const comparison = read('references/index.html').split('id="epp-studies"')[1].split('</fieldset>')[0];
  assert.equal(comparison.match(/name="epp-view"/g)?.length, 3);
  assert.match(comparison, /value="both"[^>]*checked/);
  const studies = comparison.match(/<article\b[^>]*>.*?<\/article>/gs) ?? [];
  assert.equal(studies.length, 2);
  for (const [index, terms] of [
    ['NCT00979745', '74 people', '9 months', '10:00 to 15:00', '6.0 hours', '0.8 hours', 'unreliable', '#ref-ema-assessment-2014'],
    ['NCT01605136', '94 people', '6 months', '10:00 to 18:00', '69.4 hours', '40.8 hours', '64.1 and 40.5', '#ref-fda-label-2019'],
  ].entries()) {
    for (const term of terms) assert.ok(studies[index].includes(term), term);
  }
  assert.ok(comparison.includes('#ref-langendonk-2015'));
  assert.ok(comparison.includes('/chapters/approval/#epp-trial-comparison'));
});

it('separates journal, sponsor, registry and unreported trial outcomes', () => {
  const html = read('references/index.html').split('id="evidence"')[1].split('</section>')[0];
  const reports = [...html.matchAll(/<li\b[^>]*data-report="([^"]+)"[^>]*>(.*?)<\/li>/gs)];
  assert.equal(reports.length, 7);
  assert.equal(html.match(/name="report"/g)?.length, 5);
  const expected = [
    ['01430195', 'paper', '#ref-lim-2015', '48.64%'],
    ['04525157', 'registry', '15 participants', 'no comparison group'],
    ['06109649', 'company', '#ref-clinuvel-cuv105-2026', 'no statistically significant difference'],
    ['04704713', 'registry', '0.25', '0.47'],
    ['04425746', 'registry', 'diary data', 'zero participants'],
    ['00829192', 'missing', 'planned participants', 'No results were posted'],
    ['05854784', 'registry', 'six participants', '+2.5'],
  ];
  for (const [id, kind, source, result] of expected) {
    const row = reports.find(r => r[2].includes('#ref-nct' + id));
    assert.ok(row && row[1] === kind && row[2].includes(source) && row[2].includes(result), id);
    assert.ok(html.includes('value="' + kind + '"'));
  }
});

it('pairs each approval with the correct event and two original documents', () => {
  const html = read('references/index.html').split('id="evidence"')[1].split('</section>')[0];
  assert.equal(html.match(/name="jurisdiction"/g)?.length, 5);
  const refs = JSON.parse(read('references.json')).references as { id: string; url: string }[];
  for (const [event, date, first, second] of [
    ['eu-authorization', '2014-12-22', 'ema-scenesse', 'ema-assessment-2014'],
    ['us-approval', '2019-10-08', 'fda-approval-letter-2019', 'fda-review-2019'],
    ['australia-approval', '2020-10-22', 'tga-decision-2020', 'tga-auspar-2021'],
    ['canada-approval', '2026-07-09', 'health-canada-noc-37875', 'health-canada-monograph-2026'],
  ]) {
    const rows = html.split('data-decision="' + event + '"').slice(1).map(s => s.split('</li>')[0]);
    assert.equal(rows.length, 2);
    assert.ok(html.includes('value="' + event + '"'));
    assert.ok(rows[0].includes('datetime="' + date + '"'));
    assert.ok(rows[0].includes('/timeline/#event-' + event));
    if (event === 'australia-approval') assert.match(rows[0], /26 October 2020.*18 November 2020/);
    for (const [i, id] of [first, second].entries()) {
      const url = refs.find(r => r.id === id)!.url;
      assert.ok(rows[i].includes('#ref-' + id));
      assert.ok(rows[i].replaceAll('&amp;', '&').includes('href="' + url + '"'));
    }
  }
});

it('compares three residue sequences with separate recognition and structural marks', () => {
  const html = read('atlas/index.html');
  const block = html.split('id="compare-peptides"')[1].split('</section>')[0];
  assert.equal(block.match(/name="peptide-focus"/g)?.length, 2);
  const rows = [...block.matchAll(/<article\b[^>]*>(.*?)<\/article>/gs)];
  assert.equal(rows.length, 3);
  for (const [i, seq] of [alphaMsh, afamelanotide, melanotanII].entries()) {
    const cells = [...rows[i][1].matchAll(/<span([^>]*)>([^<]+)<\/span>/g)];
    assert.deepEqual(cells.map(c => c[2]), [...seq]);
    assert.deepEqual(cells.filter(c => c[1].includes('core')).map(c => c[2]),
      ['His', i ? 'D-Phe' : 'Phe', 'Arg', 'Trp']);
    assert.deepEqual(cells.filter(c => c[1].includes('change')).map(c => c[2]),
      [[], ['Nle', 'D-Phe'], ['Asp', 'Lys']][i]);
  }
  for (const id of ['al-obeidi-1989', 'dorr-1996', 'wessells-2000'])
    assert.ok(html.includes('id="ref-' + id + '"'));
});

it('preserves mouse assay values, uncertainty and clinical context', () => {
  const html = read('atlas/index.html');
  const block = html.split('id="receptor-activity"')[1].split('</section>')[0];
  assert.ok(html.includes('href="#receptor-activity"'));
  assert.equal(block.match(/name="receptor"/g)?.length, 5);
  assert.equal(block.match(/data-receptor="/g)?.length, 4);
  for (const [id, natural, analogue] of [
    ['MC1R', '31 ± 28', '0.023 ± 0.010'], ['MC3R', '26 ± 13', '0.24 ± 0.05'],
    ['MC4R', '24 ± 6.2', '0.16 ± 0.02'], ['MC5R', '20 ± 13', '0.14 ± 0.03'],
  ]) {
    const row = block.split('data-receptor="' + id + '"')[1].split('</tr>')[0];
    assert.ok(block.includes('value="' + id + '"'));
    assert.ok(row.includes('scope="row"'));
    assert.ok(row.includes(natural) && row.indexOf(analogue) > row.indexOf(natural));
  }
  for (const term of ['mouse receptor', 'standard error', 'nM', '#ref-todorovic-2016',
    '#ref-langendonk-2015', '#ref-fda-label-2019', '/chapters/approval/#epp-trial-comparison'])
    assert.ok(block.includes(term), term);
});

it('pairs peptide traces with the deposited chains and original coordinate coverage', () => {
  const html = read('atlas/index.html').split('id="structures"')[1].split('</section>')[0];
  assert.equal(html.match(/data-model=/g)?.length, 6);
  for (const [i, id] of ['7F4D','7F4F','7F53','7F54','7PIV','8INR'].entries()) {
    const row = html.split('data-model="' + id + '"')[1].split('</figure>')[0];
    assert.ok(row.includes('Chain ' + 'MFLLPL'[i]));
    assert.ok(row.includes(i < 2 ? '2–13' : '1–13'));
    assert.equal(row.match(/<circle\b/g)?.length, i < 2 ? 14 : 15);
    assert.ok(row.includes([1,3,4].includes(i) ? '4 Nle · 7 D-Phe' : '4 Met · 7 Phe'));
    for (const path of ['structure', '3d-view']) assert.ok(row.includes('https://www.rcsb.org/' + path + '/' + id));
  }
});

it('overlays only matched receptor traces and preserves deposited coordinates', () => {
  const html = read('atlas/index.html');
  const overlay = html.split('id="structure-overlay"')[1].split('</fieldset>')[0];
  assert.equal(overlay.match(/data-pair="/g)?.length, 3);
  assert.equal(overlay.match(/name="pair"/g)?.length, 3);
  assert.ok(!overlay.includes('8INR'));
  for (const [native, analogue] of [['7F4D','7F4F'], ['7F53','7F54'], ['7F53','7PIV']]) {
    const pair = overlay.split('data-pair="' + analogue + '"')[1].split('</figure>')[0];
    const traces = [...pair.matchAll(/<polyline\b[^>]*points="([^"]+)"/g)];
    assert.equal(traces.length, 2);
    for (const [i, id] of [native, analogue].entries()) {
      const single = html.split('data-model="' + id + '"')[1].split('</figure>')[0];
      assert.ok(single.includes('points="' + traces[i][1] + '"'));
      assert.ok(pair.includes('/structure/' + id));
      const points = traces[i][1].split(' ');
      for (const n of [4, 7]) {
        const point = points[points.length - 14 + n].replace(',', ' ');
        assert.ok(pair.includes('translate(' + point + ')'), id);
      }
    }
    assert.ok(pair.includes('stroke-dasharray') && pair.includes('4 Nle · 7 D-Phe'));
  }
});

it('reports receptor neighbours for each peptide and separates shared contacts', () => {
  const html = read('atlas/index.html');
  assert.equal(html.match(/data-neighbours="/g)?.length, 6);
  assert.equal(html.match(/data-comparison="/g)?.length, 3);
  assert.ok(html.includes('id="contact-method"'));
  const contacts = JSON.parse(readFileSync(join(root, 'src/data/structure-contacts.json'), 'utf8'));
  for (const [id, counts] of Object.entries({
    '7F4D': [6,8], '7F4F': [3,7], '7F53': [3,6], '7F54': [3,6], '7PIV': [3,6], '8INR': [6,5],
  })) {
    const single = html.split('data-neighbours="' + id + '"')[1].split('</details>')[0];
    for (const [index, n] of [4,7].entries()) {
      const residues: string[] = contacts[id][n];
      assert.equal(new Set(residues).size, counts[index]);
      assert.ok(single.includes(residues.join(', ')));
    }
  }
  for (const [a,b] of [['7F4D','7F4F'],['7F53','7F54'],['7F53','7PIV']]) {
    const pair = html.split('data-comparison="' + b + '"')[1].split('</details>')[0];
    const lists = [...pair.matchAll(/<dd\b[^>]*>([^<]*)<\/dd>/g)].map(m => m[1]);
    assert.equal(lists.length, 6);
    for (const [i,n] of [4,7].entries()) {
      const [shared, first, second] = lists.slice(i*3,i*3+3).map(s => s === 'None' ? [] : s.split(', '));
      assert.deepEqual([...shared,...first].sort(), [...contacts[a][n]].sort());
      assert.deepEqual([...shared,...second].sort(), [...contacts[b][n]].sort());
      assert.ok(first.every(r => !second.includes(r)));
    }
  }
});

it('distinguishes alpha-carbon coverage from side-chain gaps and alternate positions', () => {
  const html = read('atlas/index.html');
  const records = JSON.parse(readFileSync(join(root, 'src/data/structure-provenance.json'), 'utf8'));
  assert.equal(html.match(/data-coverage="/g)?.length, 6);
  for (const id of ['7F4D','7F4F','7F53','7F54','7PIV','8INR']) {
    const block = html.split('data-coverage="' + id + '"')[1].split('</details>')[0];
    const r = records[id];
    assert.match(r.sha256, /^[a-f0-9]{64}$/);
    assert.ok(block.includes(r.revision) && block.includes(r.resolution + ' Å'));
    assert.ok(block.includes('#ref-pdb-' + id.toLowerCase()));
    const missing = ['7F4D','7F4F'].includes(id);
    assert.equal(block.includes('Ser1 has no modelled alpha carbon'), missing);
    assert.ok(block.includes(missing ? '12 of 13' : '13 of 13'));
    assert.equal(block.includes('Tyr2 has missing side-chain atoms'), id === '7F4D');
    assert.equal(block.includes('Glu5 and His6'), id === '7F53');
  }
});

it('links the calcium plots to six matching deposits and renders 38 oxygen distances', () => {
  const html = read('atlas/index.html');
  const block = html.split('id="calcium"')[1].split('</section>')[0];
  const data = JSON.parse(readFileSync(join(root, 'src/data/calcium.json'), 'utf8'));
  assert.ok(html.includes('href="#calcium"'));
  assert.equal(block.match(/data-calcium="/g)?.length, 6);
  assert.equal(block.match(/<circle\b/g)?.length, 38);
  assert.equal(block.match(/name="calcium-view"/g)?.length, 4);
  for (const [id, family, glu] of [
    ['7F4D','MC1R','2.07'], ['7F4F','MC1R','2.70'], ['7F53','MC4R','2.39'],
    ['7F54','MC4R','2.73'], ['7PIV','MC4R','2.68'], ['8INR','MC5R','2.70'],
  ]) {
    const row = block.split('data-calcium="' + id + '"')[1].split('</article>')[0];
    assert.ok(row.includes('data-family="' + family + '"'));
    assert.ok(row.includes('#ref-pdb-' + id.toLowerCase()));
    assert.ok(row.includes('Glu5 O') && row.includes(glu + ' Å'));
    assert.equal(data[id].peptide.length, id === '7F4D' ? 1 : 2);
    for (const [label, value] of [...data[id].peptide, ...data[id].receptor]) {
      assert.ok(value > 0 && value <= 3.5);
      assert.ok(row.includes(label) && row.includes(value.toFixed(2) + ' Å'));
    }
  }
  assert.ok(block.includes('outside the cut-off') && block.includes('position A'));
});

it('publishes the Insights guide with a single canonical and traceable citations in reading order', () => {
  const hub = read('insights/index.html');
  const guide = read(dosageGuide.path.slice(1) + 'index.html');
  const resources = read('resources.xml');
  assert.ok(read('index.html').includes('href="/insights/"'));
  assert.ok(hub.includes('href="' + dosageGuide.path + '"'));
  assert.ok(read('chapters/one-name-two-worlds/index.html').includes('href="' + dosageGuide.path + '"'));
  for (const path of ['/insights/', dosageGuide.path]) {
    assert.equal(resources.split('<loc>' + site.url + path + '</loc>').length, 2);
    assert.ok(!read('sitemap.xml').includes('<loc>' + site.url + path + '</loc>'));
  }
  const data = JSON.parse(guide.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)![1]!);
  assert.equal(data['@type'], 'Article');
  assert.equal(data.url, site.url + dosageGuide.path);
  assert.equal(data.headline, dosageGuide.title);
  assert.equal(data.dateModified, dosageGuide.lastChecked);
  const cited = [...new Set([...guide.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
  assert.deepEqual(cited, dosageGuide.sources);
  assert.deepEqual(data.citation.map((c: { '@id': string }) => c['@id']),
    cited.map(id => site.url + '/references/#ref-' + id));
  const refs = JSON.parse(read('references.json')).references as { id: string; referencedIn: { path: string }[] }[];
  for (const id of cited) {
    assert.ok(guide.includes('id="ref-' + id + '"'));
    assert.ok(refs.find(r => r.id === id)?.referencedIn.some(u => u.path === data.url + '#ref-' + id), id);
  }
  const faq = guide.split('aria-labelledby="questions"')[1]!.split('</section>')[0]!;
  for (const topic of ['dosing', 'vials', 'effects', 'approval', 'cost']) {
    assert.ok(faq.includes('href="#' + topic + '"'));
    assert.ok(faq.includes('<h3 id="' + topic + '"'));
  }
  const answers = [...faq.matchAll(/<details\b[^>]*>(.*?)<\/details>/gs)].map(m => m[1]!);
  assert.equal(answers.length, 18);
  const fragments = new Set<string>();
  for (const answer of answers) {
    assert.match(answer, /<summary\b[^>]*>[^<]+\?<\/summary>/);
    const fragment = answer.split('</summary>')[1]?.match(/<div\b[^>]*\bid="([^"]+)"/)?.[1];
    assert.ok(fragment && answer.includes('href="#' + fragment + '"'));
    fragments.add(fragment);
    assert.match(answer, /href="#ref-/);
  }
  assert.equal(fragments.size, 18);
  assert.ok(faq.includes('href="' + pigmentStudy.path + '"'));
  assert.ok(faq.includes('href="tel:+18002221222"'));
  assert.ok(faq.includes('J7352') && faq.includes('$47,094.72'));
  assert.match(guide, /1999 open-label study/);
  assert.doesNotMatch(guide, /U-100|bacteriostatic|2 mg per day/i);
});

it('maps every residue selector to its matching position in deposited model 7F54', () => {
  const html = read('atlas/index.html');
  const explorer = html.split('id="residues"')[1]!.split('</fieldset>')[0]!;
  const model = html.split('data-model="7F54"')[1]!.split('</figure>')[0]!;
  const trace = model.match(/<polyline[^>]+points="([^"]+)"/)![1]!;
  assert.ok(explorer.includes('points="' + trace + '"'));
  const points = trace.split(' ');
  const labels = [...explorer.matchAll(/<label([^>]*)>(.*?)<\/label>/gs)];
  assert.equal(labels.length, afamelanotide.length);
  assert.equal(points.length, labels.length);
  assert.equal(explorer.match(/\bchecked\b/g)?.length, 1);
  assert.ok(explorer.includes('href="#ref-pdb-7f54"'));
  for (const [i, code] of afamelanotide.entries()) {
    const id = 'residue-' + String(i + 1).padStart(2, '0');
    const [, attrs, label] = labels[i]!;
    assert.equal(attrs!.includes('is-substitution'), code !== alphaMsh[i]);
    assert.ok(label!.includes('aria-describedby="' + id + '"'));
    assert.ok(label!.includes('<strong>' + code + '</strong>'));
    const panel = explorer.split('id="' + id + '"')[1]!.split('</svg>')[0]!;
    assert.ok(panel.includes('translate(' + points[i]!.replace(',', ' ') + ')'));
    assert.ok(panel.includes('href="#bound-trace"'));
  }
});

it('separates release, plasma, pigmentation and the FDA diary endpoint on all three pages', () => {
  for (const path of [dosageGuide.path, '/chapters/the-implant/', '/chapters/approval/']) {
    const html = read(path.slice(1) + 'index.html');
    const metadata = JSON.parse(html.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)![1]!);
    const order = [...new Set([...html.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
    assert.deepEqual(metadata.citation.map((r: { '@id': string }) => r['@id']),
      order.map(id => site.url + '/references/#ref-' + id), path);
    const block = html.split('id="implant-evidence"')[1]!.split('</fieldset>')[0]!;
    assert.equal(block.match(/name="implant-measure"/g)?.length, 4, path);
    assert.equal(block.match(/<input[^>]*checked/g)?.length, 1, path);
    for (const [name, value, source] of [
      ['release', 'Over 90% by day 5', 'ema-product-information'],
      ['plasma', '9 of 12 at 96 hours', 'fda-label-2024'],
      ['skin', '1 to 3 weeks later', 'levine-1991'],
      ['epp', '180 days of diaries', 'fda-label-2024'],
    ] as const) {
      assert.ok(block.includes('aria-controls="result-' + name + '"'), name);
      const panel = block.split('id="result-' + name + '"')[1]!.split('class="measure-result"')[0]!;
      assert.ok(panel.includes(value) && panel.includes('href="#ref-' + source + '"'), name);
      assert.ok(html.includes('id="ref-' + source + '"'), path);
    }
    const blood = block.split('id="result-plasma"')[1]!.split('</svg>')[0]!;
    assert.equal(blood.match(/<circle\b/g)?.length, 12);
    assert.equal(blood.match(/fill="none"/g)?.length, 3);
    for (const value of ['36 hours', '50 to 60 days', '64.1 hours', '40.5 hours']) {
      assert.ok(block.includes(value), path + ' ' + value);
    }
  }
});

it('keeps dated records, references and chapter routes intact in the timeline', () => {
  const html = read('timeline/index.html');
  const events = [...html.matchAll(/<li class="timeline-event" id="event-([^"]+)">([^]*?)<\/li>/g)];
  assert.deepEqual(events.map(m => m[1]), timeline.map(e => e.id));
  const decades = new Set(timeline.map(e => e.date.slice(0, 3) + '0'));
  for (const decade of decades) {
    assert.ok(html.includes('href="#decade-' + decade + '"'));
    assert.ok(html.includes('id="decade-' + decade + '"'));
  }
  for (const [i, e] of timeline.entries()) {
    const entry = events[i]![2]!;
    assert.ok(entry.includes('href="#event-' + e.id + '"'));
    assert.ok(entry.includes('<time datetime="' + e.date + '">' + e.label + '</time>'));
    assert.ok(entry.includes('data-kind="' + e.category + '"'));
    assert.equal(entry.includes('Company statement'), !!e.companyStatement);
    assert.deepEqual([...entry.matchAll(/href="\/references\/#ref-([^"]+)"/g)].map(m => m[1]), e.sources);
    if (e.chapter) {
      assert.ok(entry.includes('href="/chapters/' + e.chapter + '/"'));
      assert.ok(entry.includes('src="/art/' + e.chapter + '.webp"'));
    }
  }
  assert.equal(html.match(/name="milestone"/g)?.length, 6);
  assert.ok(html.includes('href="/atlas/#residues"'));
});

it('connects the pigment article, the seven CUV028 measurements and their sources', () => {
  const { path, title, sources } = pigmentStudy;
  const html = read(path.slice(1) + 'index.html');
  const hub = read('insights/index.html');
  const parse = (s: string) => JSON.parse(s.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)![1]!);
  const article = parse(html);
  assert.equal(article['@type'], 'Article');
  assert.equal(article.headline, title);
  assert.equal(article.url, site.url + path);
  assert.ok(parse(hub).hasPart.some((p: { url: string }) => p.url === article.url));
  for (const page of ['insights/', dosageGuide.path.slice(1), 'chapters/the-implant/', 'chapters/the-signal/']) {
    assert.ok(read(page + 'index.html').includes('href="' + path), page);
  }
  assert.ok(read('resources.xml').includes(site.url + path + '</loc>'));
  const order = [...new Set([...html.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
  assert.deepEqual(order, sources);
  assert.deepEqual(article.citation.map((c: { '@id': string }) => c['@id']),
    sources.map(id => site.url + '/references/#ref-' + id));
  for (const id of sources) assert.ok(html.includes('id="ref-' + id + '"'), id);
  assert.match(html, /CUV038/);
  const chart = html.split('class="pigment-data"')[1]!.split('</figure>')[0]!;
  assert.match(chart, /CUV028/);
  const rows = [...html.split('<tbody>')[1]!.split('</tbody>')[0]!.matchAll(/<tr>(.*?)<\/tr>/gs)];
  assert.deepEqual(rows.map(row => [...row[1]!.matchAll(/<td>(.*?)<\/td>/g)].map(cell => cell[1])), [
    ['1', '3.54', '0.68', '0.00'], ['3', '3.59', '0.72', '0.05'],
    ['5', '3.75', '0.64', '0.22'], ['7', '3.94', '0.56', '0.41'],
    ['15', '4.21', '0.59', '0.68'], ['30', '4.12', '0.59', '0.58'],
    ['60', '3.91', '0.56', '0.38'],
  ]);
  assert.deepEqual([...chart.matchAll(/<rect width="(\d+)" height="14" fill="var\(--sun\)"/g)].map(m => Number(m[1])),
    [0, 20, 88, 164, 272, 232, 152]);
});

it('connects the clinical comparison to reports, citations and related reading', () => {
  const hub = read('insights/index.html');
  const graph = JSON.parse(hub.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]!);
  assert.deepEqual(graph.citation.map((c: { '@id': string }) => c['@id']),
    clinicalSources.map(id => site.url + '/references/#ref-' + id));
  assert.deepEqual(clinicalEvidence.map(row => row.year), [1991, 1997, 2009, 2014, 2015, 2019]);
  const records = JSON.parse(read('references.json')).references as {
    id: string; verified: boolean; referencedIn: { path: string }[];
  }[];
  for (const row of clinicalEvidence) {
    const report = hub.split('id="report-' + row.year + '"')[1]!.split('</article>')[0]!;
    assert.ok(hub.includes('aria-controls="report-' + row.year + '"'));
    assert.equal((report.match(/<dt\b/g) ?? []).length, 5);
    for (const id of row.sources) {
      assert.ok(report.includes('href="/references/#ref-' + id + '"'));
      const ref = records.find(r => r.id === id);
      assert.ok(ref?.verified && ref.referencedIn.some(u => u.path === site.url + '/insights/#clinical-evidence'));
    }
    const url = new URL(row.path, site.url);
    assert.ok(report.includes('href="' + row.path + '"'));
    assert.ok(read(url.pathname.slice(1) + 'index.html').includes('id="' + url.hash.slice(1) + '"'), row.path);
  }
  for (const path of [dosageGuide.path, pigmentStudy.path, '/references/', '/chapters/approval/']) {
    assert.ok(read(path.slice(1) + 'index.html').includes('href="/insights/#clinical-evidence"'), path);
  }
  for (const chapter of ['the-implant', 'approval']) {
    assert.ok(read('chapters/' + chapter + '/index.html').includes('href="' + dosageGuide.path + '#'));
  }
});

it('keeps the Scenesse billing example, citations and article links in agreement', () => {
  const { path, sources } = costStudy;
  const html = read(path.slice(1) + 'index.html');
  const hub = read('insights/index.html');
  const schema = (page: string) => JSON.parse(page.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]!);
  const article = schema(html);
  assert.equal(article['@type'], 'Article');
  assert.equal(article.url, site.url + path);
  assert.equal(article.headline, costStudy.title);
  assert.equal(article.image, site.url + '/og' + path.slice(0, -1) + '.png');
  assert.ok(schema(hub).hasPart.some((p: { url: string }) => p.url === article.url));
  assert.ok(read('resources.xml').includes('<loc>' + article.url + '</loc>'));
  for (const from of ['insights/', 'references/', dosageGuide.path.slice(1), pigmentStudy.path.slice(1)]) {
    assert.ok(read(from + 'index.html').includes('href="' + path), from);
  }
  const cited = [...new Set([...html.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
  assert.deepEqual(cited, sources);
  assert.deepEqual(article.citation.map((c: { '@id': string }) => c['@id']),
    sources.map(id => site.url + '/references/#ref-' + id));
  const refs = JSON.parse(read('references.json')).references as { id: string; referencedIn: { path: string }[] }[];
  for (const id of sources) {
    assert.ok(html.includes('id="ref-' + id + '"'));
    assert.ok(refs.find(r => r.id === id)?.referencedIn.some(u => u.path === article.url + '#ref-' + id), id);
  }
  const fee = html.split('class="fee"')[1]!.split('</figure>')[0]!;
  assert.match(fee, /J7352/);
  const amounts = [...fee.matchAll(/<dd\b[^>]*>([^<]+)<\/dd>/g)].map(m => m[1]);
  const total = (294342 * 16 / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  assert.deepEqual(amounts, ['$2,943.42', '× 16', total]);
  assert.match(html, /thought experiment/);
  assert.ok(html.includes('£13,209') && html.includes('excluding VAT'));
});

it('keeps the fictional COA distinct from sources and links each finding to its explanation', () => {
  const { path, sources, title } = analysisStudy;
  const html = read(path.slice(1) + 'index.html');
  const schema = (page: string) => JSON.parse(page.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]!);
  const article = schema(html);
  assert.equal(article['@type'], 'Article');
  assert.equal(article.headline, title);
  assert.equal(article.url, site.url + path);
  assert.equal(article.image, site.url + '/og' + path.slice(0, -1) + '.png');
  assert.ok(schema(read('insights/index.html')).hasPart.some((item: { url: string }) => item.url === article.url));
  assert.ok(read('resources.xml').includes('<loc>' + article.url + '</loc>'));
  const entryPoints = [
    ['/insights/', 'lab-report'],
    ['/references/', 'read-area'],
    ['/references/', 'read-identity'],
    [dosageGuide.path, 'read-content'],
    [dosageGuide.path, 'read-sterility'],
    [costStudy.path, 'read-equivalence'],
  ] as const;
  for (const [from, fragment] of entryPoints) {
    assert.ok(read(from.slice(1) + 'index.html').includes('href="' + path + '#' + fragment + '"'), from + fragment);
  }
  const cited = [...new Set([...html.matchAll(/href="#ref-([^"]+)"/g)].map(m => m[1]))];
  assert.deepEqual(cited, sources);
  assert.deepEqual(article.citation.map((c: { '@id': string }) => c['@id']),
    sources.map(id => site.url + '/references/#ref-' + id));
  const refs = JSON.parse(read('references.json')).references as { id: string; referencedIn: { path: string }[] }[];
  for (const id of sources) {
    assert.ok(html.includes('id="ref-' + id + '"'));
    assert.ok(refs.find(r => r.id === id)?.referencedIn.some(u => u.path === article.url + '#ref-' + id), id);
  }
  const report = html.split('class="lab-sheet"')[1]!.split('class="sheet-note"')[0]!;
  const note = html.split('class="margin-note"')[1]!.split('</details>')[0]!;
  assert.ok(!report.includes('wessells-2000'));
  assert.ok(note.includes('href="#ref-wessells-2000"'));
  assert.match(note, /17 of 20 men/);
  assert.match(note, /13 of 19 occasions/);
  assert.match(note, /4 of 21 after placebo/);
  assert.ok(note.includes('href="/chapters/two-melanotans/#the-second-road-desire"'));
  assert.match(report, /Fictional sample/);
  assert.match(html, /All results are invented/);
  assert.equal((report.match(/href="#read-/g) ?? []).length, 5);
  for (const key of ['area', 'content', 'identity', 'sterility', 'equivalence']) {
    assert.ok(report.includes('href="#read-' + key + '" aria-controls="read-' + key + '"'));
    const panel = report.split('id="read-' + key + '"')[1]!.split('</section>')[0]!;
    assert.match(panel, /Fictional sample/);
    assert.match(panel, /href="#ref-/);
    if (key === 'area' || key === 'content') {
      const percent = key === 'area' ? 99 : 84;
      const widths = [...panel.matchAll(/<rect\b[^>]*width="(\d+)"/g)].map(m => Number(m[1]));
      assert.deepEqual(widths, [100, percent]);
      assert.ok(panel.includes(percent + '%'));
    }
  }
});
