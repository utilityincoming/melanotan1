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

  for (const path of ['/', '/chapters/the-arizona-idea/', '/atlas/', '/chapters/a-different-patient/']) {
    const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 768, 1440]) {
      await page.emulateMedia({ colorScheme: width === 768 ? 'dark' : 'light' });
      await page.setViewportSize({ width, height: 900 });
      const state = await page.evaluate(() => {
        const style = selector => getComputedStyle(document.querySelector(selector));
        const photo = document.querySelector('.opening-visual');
        const title = document.querySelector('.opening-title');
        return {
          loaded: [...document.querySelectorAll('link[rel="stylesheet"]')].every(link => link.sheet),
          shared: !!document.querySelector('link[rel="stylesheet"][href^="/theme.css?v="]')?.sheet,
          body: style('body').fontFamily,
          heading: style('h1').fontFamily,
          fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family),
          navigation: style('.site-header ul').display,
          overflow: document.documentElement.scrollWidth > innerWidth,
          split: photo && title && photo.getBoundingClientRect().left >= title.getBoundingClientRect().right - 1,
        };
      });
      console.log(path, width, state);
      assert.ok(state.loaded && state.shared);
      assert.match(state.body, /Literata/);
      assert.match(state.heading, path === '/' ? /Literata/ : /Archivo/);
      for (const font of ['Literata', 'Archivo']) assert.ok(state.fonts.some(name => name.includes(font)), font);
      assert.equal(state.navigation, 'flex');
      assert.equal(state.overflow, false);
      if (path === '/') {
        assert.equal(state.split, width === 1440);
        const columns = await page.locator('.illustrated ol').evaluate(el =>
          getComputedStyle(el).gridTemplateColumns.split(' ').length);
        assert.equal(columns, width === 320 ? 1 : width === 768 ? 2 : 3);
        await page.locator('.frontispiece img').evaluate(img => img.decode());
      }
    }
  }
} finally {
  await browser.close();
}
