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

import { notices, pubmed, trial, evidence } from '../scripts/evidence.mjs';

it('checks permitted DOI hops, refuses unrelated destinations and stops loops', async () => {
  const start = 'https://doi.org/10.1000/example';
  const next = 'https://link.springer.com/article/1';
  const run = async location => {
    let calls = 0;
    const result = await probe(start, async url => {
      calls++;
      if (url.href === next) return new Response(null, {status:403});
      return Response.redirect(location);
    }, async () => {});
    return [calls, result.state];
  };
  assert.deepEqual(await run(next), [2, 'restricted']);
  assert.deepEqual(await run(start), [1, 'redirect-limit']);
  assert.deepEqual(await run('https://example.com/'), [1, 'unapproved-destination']);
  assert.deepEqual(await run('http://doi.org/other'), [1, 'unapproved-destination']);
});

it('distinguishes updates to the paper from notices about other papers', () => {
  const message = { DOI: '10.1/A', 'update-to': [{ type: 'retraction' }] };
  assert.deepEqual(notices('10.1/a', { message }), []);
  message['updated-by'] = [{type:'correction', DOI:'10.1/b'}];
  assert.equal(notices('10.1/a', {message})[0].notice, '10.1/b');
  assert.throws(() => notices('10.1/c', {message}));
  const data = pubmed('<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>42</PMID>' +
    '<CommentsCorrectionsList>' +
    ['RetractionIn','ExpressionOfConcernIn','ErratumIn','RetractionOf'].map(kind =>
      '<CommentsCorrections RefType="' + kind + '"><PMID>13</PMID></CommentsCorrections>').join('') +
    '</CommentsCorrectionsList></MedlineCitation></PubmedArticle></PubmedArticleSet>');
  assert.deepEqual(data['42'].map(r => r.kind), ['RetractionIn','ExpressionOfConcernIn','ErratumIn']);
});

it('compares only matching records and preserves the last status during outages', async () => {
  const id = 'NCT00000001';
  const data = { protocolSection: { identificationModule: { nctId: id }, statusModule: { overallStatus: 'COMPLETED' } } };
  assert.equal(trial(id, data).change, null);
  assert.equal(trial(id, data, 'COMPLETED').change, null);
  assert.equal(trial(id, data, 'RECRUITING').change.previous, 'RECRUITING');
  assert.throws(() => trial('NCT00000002', data));
  const gaps = [];
  const result = await evidence([{id, type:'trial'}], {[id]:'RECRUITING'}, (_, item) => gaps.push(item),
    async () => { throw Error('timeout'); }, async () => {});
  assert.equal(result.next[id], 'RECRUITING');
  assert.equal(gaps[0].state, 'incomplete');
});
