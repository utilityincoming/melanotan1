import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { findBrokenLinks } from '../src/lib/links.ts';

const origin = 'https://melanotan1.com';

function linksIn(html: string) {
  const dist = mkdtempSync(join(tmpdir(), 'links-'));
  try {
    mkdirSync(join(dist, 'about'));
    writeFileSync(join(dist, 'about/index.html'), '<h2 id="names">Names</h2>');
    writeFileSync(join(dist, 'index.html'), html);
    return findBrokenLinks(dist, origin);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
}

it('passes links that resolve', () => {
  const html = `<p id="x"></p><a href="/about/#names">a</a><a href="#x">b</a>
    <a href="${origin}/about/">c</a><a href="https://elsewhere.example/">d</a>`;
  assert.deepEqual(linksIn(html), []);
});

it('fails a missing page, a missing fragment and a missing trailing slash', () => {
  const found = linksIn('<a href="/gone/">a</a>\n<a href="/about/#gone">b</a>\n<a href="/about">c</a>');
  assert.deepEqual(
    found.map((b) => [b.file, b.line, b.why]),
    [
      ['index.html', 1, 'no such page or file'],
      ['index.html', 2, 'no such #fragment'],
      ['index.html', 3, 'needs a trailing slash'],
    ],
  );
});
