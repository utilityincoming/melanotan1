import { it } from 'node:test';
import assert from 'node:assert/strict';
import { age, classify, pageIssues, probe } from '../scripts/editorial-monitor.mjs';

it('applies a strict UTC 180-day boundary and rejects bad dates', () => {
  assert.equal(age('2026-01-01', '2026-06-30'), 'current');
  assert.equal(age('2026-01-01', '2026-07-01'), 'stale');
  for (const date of ['2026-02-30', '2027-01-01', undefined])
    assert.equal(age(date, '2026-12-28'), 'invalid');
});
it('distinguishes access restrictions and moved records from missing records', async () => {
  assert.equal(classify(403), 'restricted');
  assert.equal(classify(429), 'restricted');
  assert.equal(classify(301), 'redirect');
  for (const [codes, expected] of [[[404, 200], 'reachable'], [[410, 410], 'missing'], [[500, 503], 'uncertain']]) {
    const result = await probe('https://example.org/', async (_, options) => {
      assert.equal(options.redirect, 'manual');
      return new Response(null, { status: codes.shift() });
    }, async () => {});
    assert.equal(result.state, expected);
    assert.equal(codes.length, 0);
  }
});
it('flags noindex, beacon injection and citation drift', () => {
  const html = '<link rel="canonical" href="https://example.org/"><vercel-analytics></vercel-analytics>';
  assert.deepEqual(pageIssues('https://example.org/', html, html), []);
  assert.equal(pageIssues('https://example.org/', html + '<a href="#ref-a">', html +
    '<meta name="robots" content="noindex"><script data-cf-beacon>').length, 3);
});
