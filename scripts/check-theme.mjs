import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const production = process.argv.includes('--production');
const origin = production ? 'https://melanotan1.com' : 'http://localhost:4321';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  if (!production) {
    // Serve only the built files, without a dev server or outside network.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const path = 'dist' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : '');
      return url.origin === origin && existsSync(path) ? route.fulfill({ path }) : route.abort();
    });
  } else {
    for (const path of ['/theme.css', '/_astro/Base.DSu8j8ws.css', '/_astro/Base.BNDyfa59.css']) {
      const response = await page.request.get(origin + path);
      assert.equal(response.status(), 200, path);
      assert.match(response.headers()['content-type'] ?? '', /^text\/css/i, path);
      assert.match(await response.text(), /\.opening-visual\b/, path);
      assert.match(response.headers()['cache-control'] ?? '', /max-age=0\b|no-cache|no-store/, path);
    }
  }

  const analysis = '/peptide-certificate-of-analysis/';
  const cost = '/scenesse-cost-melanotan-1-price/';
  const guide = '/melanotan-1-dosage-guide/';
  const pigment = '/why-pigmentation-outlasts-afamelanotide/';
  const paths = ['/', '/atlas/', '/timeline/', '/insights/', guide, pigment, cost, analysis];
  const chapterPaths = [];
  const missing = production ? '/chapters/missing-page-check/' : '/404.html';
  paths.push('/illustrations/', '/references/', '/about/', '/glossary/', missing);
  for (const path of paths) {
    const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), path === missing && production ? 404 : 200, path);
    if (path === missing) {
      assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');
      assert.equal(await page.locator('.missing nav a').count(), 2);
      assert.ok(await page.locator('.missing .eclipse').isVisible());
    }
    if (path === '/') {
      const chapters = await page.locator('.chapter-index .slat a').evaluateAll(links =>
        links.map(a => a.getAttribute('href')));
      assert.equal(chapters.length, 9);
      chapterPaths.push(...chapters);
      paths.push(...chapters);
    }
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 1440]) {
      await page.emulateMedia({ colorScheme: width === 768 ? 'dark' : 'light' });
      await page.setViewportSize({ width, height: 900 });
      const state = await page.evaluate(() => {
        const style = selector => getComputedStyle(document.querySelector(selector));
        const photo = document.querySelector('.opening-visual');
        const heading = document.querySelector('h1');
        return {
          loaded: [...document.querySelectorAll('link[rel="stylesheet"]')].every(link => link.sheet),
          shared: !!document.querySelector('link[rel="stylesheet"][href^="/theme.css?v="]')?.sheet,
          body: style('body').fontFamily,
          heading: style('h1').fontFamily,
          fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family),
          navigation: style('.masthead nav > ul').display,
          menu: style('.menu').display,
          overflow: document.documentElement.scrollWidth > innerWidth,
          stacked: photo && photo.getBoundingClientRect().bottom <= heading.getBoundingClientRect().top,
        };
      });
      console.log(path, width, state);
      assert.ok(state.loaded && state.shared);
      assert.match(state.body, /Literata/);
      assert.match(state.heading, /Literata/);
      for (const font of ['Literata', 'Archivo']) assert.ok(state.fonts.some(name => name.includes(font)), font);
      const mobile = width <= 768;
      assert.equal(state.navigation, mobile ? 'none' : 'flex');
      assert.equal(state.menu, mobile ? 'block' : 'none');
      if (mobile) {
        const toggle = page.locator('.menu summary');
        await toggle.click();
        assert.equal(await page.locator('.menu a:visible').count(), 5);
        assert.ok(await page.locator('.menu a:visible').evaluateAll(links =>
          links.every(link => link.getBoundingClientRect().height >= 44)));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await toggle.press('Enter');
        assert.equal(await page.locator('.menu a:visible').count(), 0);
      }
      assert.equal(await page.locator('.masthead nav a:visible').count(), mobile ? 0 : 5);
      assert.equal(state.overflow, false);
      if (path === '/illustrations/') {
        const notes = page.locator('.spread fieldset');
        assert.equal(await notes.count(), chapterPaths.length);
        assert.deepEqual(await page.locator('.spread .context').evaluateAll(links =>
          links.map(a => a.getAttribute('href'))), chapterPaths.map(p => p + '#visual-note'));
        await page.locator('.plate-cover a[href="#turning-point"]').click();
        assert.ok(await page.locator('#turning-point:target').isVisible());
        const shape = notes.nth(3);
        await shape.locator('label').last().click();
        assert.ok(await shape.locator('.note-view').last().isVisible());
        assert.equal(await notes.locator('.note-view:visible').count(), chapterPaths.length);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await shape.locator('input:checked').press('ArrowLeft');
        assert.ok(await shape.locator('.note-view').first().isVisible());
        if (width === 1440) {
          await page.emulateMedia({ media: 'print' });
          assert.equal(await notes.locator('.note-view:visible').count(), chapterPaths.length * 2);
          await page.emulateMedia({ media: 'screen' });
        }
      }
      if (path === '/about/' || path === '/glossary/') {
        const target = path === '/about/' ? '#editorial' : '#mc1r';
        await page.locator('.guide-index a[href="' + target + '"]').click();
        assert.ok(await page.locator(target + ':target').evaluate(el => {
          const rect = el.getBoundingClientRect();
          return rect.top >= 0 && rect.bottom <= innerHeight;
        }));
        await page.locator('.footer-top').click();
        assert.equal(await page.evaluate(() => scrollY), 0);
      }
      if (path === '/insights/') {
        const reports = page.locator('.reports article:visible');
        const selection = () => reports.evaluateAll(rows => rows.map(row => row.id));
        assert.deepEqual(await selection(), ['report-1991', 'report-2015']);
        await page.locator('#pick-1991').press('Space');
        await page.locator('#pick-2019').click();
        assert.deepEqual(await selection(), ['report-2015', 'report-2019']);
        for (const box of await page.locator('.clinical input').all()) await box.check();
        assert.equal(await reports.count(), 6);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        for (const box of await page.locator('.clinical input').all()) await box.uncheck();
        assert.ok(await page.locator('.clinical .empty').isVisible());
        await page.locator('.clinical button[type="reset"]').click();
        assert.deepEqual(await selection(), ['report-1991', 'report-2015']);
        if (width === 1440) {
          await page.emulateMedia({ media: 'print' });
          assert.equal(await reports.count(), 6);
          await page.emulateMedia({ media: 'screen' });
        }
        for (const href of [guide, pigment, cost, analysis]) {
          assert.ok(await page.locator('h2 a[href="' + href + '"]').isVisible());
        }
      }
      if (path === analysis) {
        const note = page.locator('.margin-note');
        const summary = note.locator('summary');
        assert.ok(await note.locator('#desire').isHidden());
        await summary.press('Enter');
        assert.ok(await note.locator('#desire').isVisible());
        assert.ok(await note.locator('a[href="#ref-wessells-2000"]').first().isVisible());
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await summary.click();
        assert.ok(await note.locator('#desire').isHidden());
        const report = page.locator('.lab-sheet');
        const active = report.locator('.readings > section:visible');
        await page.locator('.index-links a[href="#lab-report"]').click();
        assert.ok(await report.locator('#lab-report:target').isVisible());
        assert.equal(await active.getAttribute('id'), 'read-area');
        const finding = id => report.locator('nav a[href="#read-' + id + '"]');
        const checkFinding = async id => {
          const target = 'read-' + id;
          assert.equal(new URL(page.url()).hash, '#' + target);
          assert.equal(await active.count(), 1);
          assert.equal(await active.getAttribute('id'), target);
          assert.equal(await finding(id).getAttribute('aria-controls'), target);
          assert.ok(await finding(id).evaluate(el => getComputedStyle(el).boxShadow !== 'none'));
          assert.ok(await active.locator('.cite a').first().isVisible());
          assert.ok(await finding(id).evaluate(el => el.scrollWidth <= el.clientWidth + 1));
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        };
        await finding('content').press('Enter');
        await checkFinding('content');
        for (const id of ['identity', 'sterility', 'equivalence', 'area']) {
          await finding(id).click();
          await checkFinding(id);
        }
        await page.goBack();
        await checkFinding('equivalence');
        await page.goForward();
        await checkFinding('area');
        if (width === 390 || width === 1440) {
          await page.goto(origin + analysis + '#read-sterility');
          await page.reload();
          await checkFinding('sterility');
          assert.ok(await active.evaluate(el => {
            const top = el.getBoundingClientRect().top;
            return top >= 0 && top < innerHeight;
          }));
        }
        if (width < 784) {
          await report.locator('.return').click();
          assert.ok(await report.locator('#lab-report:target').isVisible());
          assert.equal(await active.getAttribute('id'), 'read-area');
        }
        if (width === 1440) {
          await page.emulateMedia({ media: 'print' });
          assert.equal(await active.count(), 5);
          assert.ok(await report.locator('nav').isHidden());
          assert.ok(await report.locator('.sheet-note').isVisible());
          await page.emulateMedia({ media: 'screen' });
        }
      }
      if (path === cost) {
        const fee = page.locator('figure.fee');
        assert.equal(await fee.locator('dd').count(), 3);
        await page.locator('a[href="#billing-unit"]').click();
        assert.ok(await page.locator('#billing-unit:target').isVisible());
        assert.ok(await fee.getByText('$47,094.72', { exact: true }).isVisible());
        for (const row of await fee.locator('dl div').all()) {
          assert.ok(await row.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        }
        assert.ok(await page.locator('a[href="' + guide + '#implant-cost"]').isVisible());
      }
      if (path === pigment) {
        const chart = page.locator('.pigment-data');
        assert.equal(await chart.locator('li').count(), 7);
        const summary = page.locator('.pigment-values summary');
        await summary.press('Enter');
        assert.equal(await page.locator('.pigment-values tbody tr:visible').count(), 7);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await summary.press('Enter');
        assert.ok(await page.locator('.pigment-values table').isHidden());
      }
      if ([guide, '/chapters/the-implant/', '/chapters/approval/'].includes(path)) {
        const explorer = page.locator('#implant-evidence');
        const initial = path === '/chapters/approval/' ? 'epp' : 'release';
        const active = explorer.locator('.measure-result:visible');
        assert.equal(await active.getAttribute('id'), 'result-' + initial);
        for (const name of ['release', 'plasma', 'skin', 'epp']) {
          await explorer.locator('label[for="measure-' + name + '"]').click();
          assert.equal(await active.count(), 1);
          assert.equal(await active.getAttribute('id'), 'result-' + name);
          assert.ok(await active.locator('.cite a').first().isVisible());
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        await explorer.locator('#measure-epp').press('ArrowLeft');
        assert.equal(await active.getAttribute('id'), 'result-skin');
        await explorer.locator('label[for="measure-' + initial + '"]').click();
        if (width === 1440) {
          await page.emulateMedia({ media: 'print' });
          assert.equal(await active.count(), 4);
          await page.emulateMedia({ media: 'screen' });
        }
      }
      if (path === guide) {
        const faq = page.locator('.dosage-faq');
        const question = faq.locator('summary').first();
        const answer = faq.locator('details p').first();
        await question.click();
        assert.ok(await answer.isVisible());
        await question.press('Enter');
        assert.ok(await answer.isHidden());
        await faq.locator('a[href="#cost"]').click();
        assert.equal(new URL(page.url()).hash, '#cost');
        const price = faq.locator('details:has(#implant-cost)');
        await price.locator('summary').press('Enter');
        assert.ok(await price.getByText('$47,094.72', { exact: true }).isVisible());
        const items = faq.locator('details');
        assert.equal(await items.count(), 18);
        await items.evaluateAll(rows => rows.forEach(row => { row.open = true; }));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        // The next viewport reuses this page and expects collapsed answers.
        await items.evaluateAll(rows => rows.forEach(row => { row.open = false; }));
        if (width === 1440) {
          await page.goto(origin + guide + '#implant-cost');
          await price.locator('p').first().waitFor({ state: 'visible' });
          assert.ok(await price.evaluate(el => el.open));
          await page.goto(origin + guide + '#onset');
          await faq.locator('#onset p').waitFor({ state: 'visible' });
          assert.ok(await faq.locator('#onset a[href="#onset"]').isVisible());
        }
      }
      if (path === '/') {
        assert.equal(state.stacked, mobile);
        const rows = await page.locator('.chapter-index .slat').evaluateAll(items =>
          items.map(item => item.getBoundingClientRect().toJSON()));
        assert.equal(rows.length, 9);
        for (const [i, row] of rows.entries()) {
          if (i) assert.ok(row.top >= rows[i - 1].bottom - 1);
          assert.ok(row.height >= 44);
        }
        await page.locator('.frontispiece img').evaluate(img => img.decode());
        const blurbs = page.locator('.slat > p');
        assert.equal(await blurbs.count(), 9);
        assert.ok(await blurbs.evaluateAll(items => items.every(p =>
          p.clientHeight > 16 && p.scrollWidth <= p.clientWidth && p.textContent.trim())));
        const jumps = page.locator('.part-nav a');
        assert.equal(await jumps.count(), 3);
        for (const [index, id] of ['discovery', 'turning-point', 'approval'].entries()) {
          await jumps.nth(index).press('Enter');
          const target = page.locator('#' + id + ':target');
          assert.ok(await target.evaluate(el => {
            const rect = el.getBoundingClientRect();
            return rect.top >= 0 && rect.bottom <= innerHeight;
          }));
          await page.keyboard.press('Tab');
          assert.equal(await page.locator('.slat a:focus').getAttribute('href'), chapterPaths[index * 3]);
        }
        await page.locator('.cover-links a[href="#chapters"]').click();
        assert.equal(new URL(page.url()).hash, '#chapters');
      }
      if (path.startsWith('/chapters/')) {
        const cover = page.locator('.chapter-orbit img');
        await cover.evaluate(img => img.decode());
        assert.equal(await cover.getAttribute('src'), '/art/covers/' + path.split('/')[2] + '.webp');
        const chapter = chapterPaths.indexOf(path) + 1;
        const note = page.locator('#visual-note');
        const panels = note.locator('.note-view');
        assert.equal(await panels.count(), 2);
        await note.locator('label').last().click();
        assert.ok(await panels.last().isVisible());
        assert.ok(await panels.first().isHidden());
        assert.ok(await panels.last().locator('.cite a').first().isVisible());
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await note.locator('input:checked').press('ArrowLeft');
        assert.ok(await panels.first().isVisible());
        assert.ok(await panels.last().isHidden());
        if (width === 1440) {
          await page.emulateMedia({ media: 'print' });
          assert.equal(await note.locator('.note-view:visible').count(), 2);
          await page.emulateMedia({ media: 'screen' });
        }
        const markers = page.locator('.chapter-track span');
        assert.equal(await markers.count(), 9);
        assert.equal(await page.locator('.chapter-track .current').count(), 1);
        assert.ok(await markers.nth(chapter - 1).evaluate(el => el.classList.contains('current')));
        assert.equal(await page.locator('.chapter-track .earlier').count(), chapter - 1);
        const mapToggle = page.locator('.story-map summary');
        await mapToggle.press('Enter');
        assert.equal(await page.locator('.story-map a:visible').count(), 8);
        assert.equal(await page.locator('.story-map [aria-current="page"]').count(), 1);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await mapToggle.press('Enter');
        assert.equal(await page.locator('.story-map a:visible').count(), 0);
        assert.ok(await page.locator('.companion').isVisible());
        if (chapter === chapterPaths.length) {
          const scene = page.locator('.last-light img');
          await scene.scrollIntoViewIfNeeded();
          await scene.evaluate(img => img.decode());
        } else assert.ok(await page.locator('.turn-deck').isVisible());
        assert.ok(await page.locator('.chapter-deck').isVisible());
        assert.equal(await page.locator('.neighbors .next-cover').getAttribute('href'),
          chapterPaths[chapter] ?? '/#chapters');
        if (width <= 736) {
          const summary = page.locator('.contents-mobile summary');
          await summary.click();
          assert.ok(await page.locator('.contents-mobile a[href="#sources"]').isVisible());
          await summary.press('Enter');
          assert.equal(await page.locator('.contents-mobile a:visible').count(), 0);
        }
        assert.equal(await page.locator('.chapter-article > .prose').evaluate(el =>
          getComputedStyle(el, '::before').animationName), 'none');
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      if (path === '/timeline/') {
        const picker = page.locator('.year-picker');
        await page.locator('.sonoran img').evaluate(img => img.decode());
        for (const year of ['1916', '1980', '1986', '2006', '2014', '2019']) {
          await picker.getByText(year, { exact: true }).click();
          const active = picker.locator('.year-panel:visible');
          assert.equal(await active.count(), 1);
          await active.locator('img').evaluate(img => img.decode());
          const href = await active.locator('a[href^="#event-"]').getAttribute('href');
          const chapter = await active.locator('a[href^="/chapters/"]').getAttribute('href');
          assert.ok(chapterPaths.includes(chapter));
          assert.equal(await page.locator(href + ' .event-chapter').getAttribute('href'), chapter);
          assert.equal(await active.locator('h2').textContent(), await page.locator(href + ' h4').textContent());
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          assert.equal(await page.locator(href + ' time').getAttribute('datetime').then(date => date.slice(0, 4)), year);
        }
        await picker.locator('input:checked').press('ArrowLeft');
        assert.equal(await picker.locator('input:checked + label').textContent(), '2014');
        await picker.locator('.year-panel:visible a[href^="#event-"]').click();
        assert.equal(await page.locator('.timeline-event:target').getAttribute('id'), 'event-eu-authorization');
        const decades = page.locator('.decade-nav a');
        assert.equal(await decades.count(), await page.locator('.timeline-period').count());
        for (const link of await decades.all()) {
          await link.click();
          assert.equal('#' + await page.locator('.timeline-period h3:target').getAttribute('id'),
            await link.getAttribute('href'));
        }
        if (mobile) {
          await page.locator('.timeline-period header a').last().click();
          assert.equal(await page.locator('#decades:target').count(), 1);
        }
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      if (path === '/references/') {
        await page.locator('.library-art img').evaluate(img => img.decode());
        const rows = page.locator('.library-records > li');
        const total = await rows.count();
        const visible = page.locator('.library-records > li:visible');
        const chapterMenu = page.locator('.library-filters details');
        if (!await chapterMenu.evaluate(el => el.open)) await chapterMenu.locator('summary').click();
        for (const link of await page.locator('.year-index a, .library-filters nav a').all()) {
          const hash = await link.getAttribute('href');
          const expected = await page.locator('.library-records > li[data-groups~="' + hash.slice(1) + '"]').count();
          assert.ok(expected > 0);
          await link.click();
          assert.equal(await page.locator('.library-selection:target').getAttribute('id'), hash.slice(1));
          assert.equal(await visible.count(), expected);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        await page.locator('.library-selection:target a').click();
        assert.equal(await visible.count(), total);
        await page.locator('.library-filters a[href="#references-patent"]').click();
        const topic = page.locator('#evidence details').first();
        if (!await topic.evaluate(el => el.open)) await topic.locator('summary').click();
        await topic.locator('a[href="/references/#ref-sawyer-1980"]').click();
        assert.ok(await page.locator('#ref-sawyer-1980:target').isVisible());
        assert.equal(await visible.count(), total);
        await topic.locator('summary').click();
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      if (path === '/atlas/') {
        const art = page.locator('img.glass-strand');
        assert.equal(await art.getAttribute('alt'), '');
        await art.scrollIntoViewIfNeeded();
        await art.evaluate(img => img.decode());
        const options = page.locator('.pick-residue');
        assert.equal(await options.count(), 13);
        assert.deepEqual(await page.locator('.atlas-story li a').evaluateAll(links =>
          links.map(a => a.getAttribute('href'))), chapterPaths);
        await options.nth(3).click();
        for (let i = 0; i < 13; i++) {
          const index = (3 + i) % 13;
          const current = options.nth(index).locator('input');
          assert.ok(await current.isChecked());
          const panel = page.locator('.residue-detail:visible');
          assert.equal(await panel.count(), 1);
          assert.equal(await panel.getAttribute('id'), await current.getAttribute('aria-describedby'));
          assert.ok(await panel.locator('svg').isVisible());
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await current.press('ArrowRight');
        }
        await options.nth(6).click();
        assert.equal(await page.locator('.residue-detail:visible h3').innerText(), 'Phe → D-Phe');
        await page.evaluate(() => window.scrollTo(0, 0));
      }
    }
    if (path === chapterPaths[0]) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const progress = await page.locator('.chapter-article > .prose').evaluate(async el => {
        if (!CSS.supports('animation-timeline: view()') || !CSS.supports('animation-range: contain')) return null;
        const top = el.getBoundingClientRect().top + scrollY;
        const travel = el.clientHeight - innerHeight;
        const results = [];
        for (const fraction of [0, 0.5, 1]) {
          window.scrollTo({ top: top + travel * fraction, behavior: 'instant' });
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          results.push(new DOMMatrix(getComputedStyle(el, '::before').transform).a);
        }
        return results;
      });
      if (progress) {
        assert.ok(progress[0] < .03 && Math.abs(progress[1] - .5) < .04 && progress[2] > .97,
          'Expected progress to follow prose alone: ' + progress);
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
    }
  }
} finally {
  await browser.close();
}
