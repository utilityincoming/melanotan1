import { archivedSource, archivedSources } from '../src/data/archived-sources.ts';
import { captureFor, captureInventory } from '../scripts/archive.mjs';
import { routes } from '../scripts/source-routes.mjs';
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { alternateRecord, checkSources, age, classify, pageIssues, probe } from '../scripts/editorial-monitor.mjs';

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

import { registryBaseline } from '../scripts/evidence.mjs';

it('uses cached observations first and falls back per study without inventing a new status', () => {
  const records = ['nct00000001', 'nct00000002', 'nct00000003'].map(id => ({ id, type: 'trial' }));
  const seed = { NCT00000001: 'RECRUITING', NCT00000002: 'COMPLETED', NCT00000004: 'UNKNOWN' };
  const cache = { NCT00000001: 'TERMINATED', NCT00000002: '' };
  assert.deepEqual(registryBaseline(records, seed, cache), {
    restored: 1, seeded: 1, baseline: { NCT00000001: 'TERMINATED', NCT00000002: 'COMPLETED' },
  });
  assert.equal(registryBaseline(records, seed, {}).seeded, 2);
});

it('binds the dated fallback to the cited ClinicalTrials.gov records', async () => {
  const { readFileSync } = await import('node:fs');
  const { references } = await import('../src/data/references.ts');
  const snapshot = JSON.parse(readFileSync(new URL('../scripts/registry-snapshot.json', import.meta.url), 'utf8'));
  const studies = references.filter(r => r.type === 'trial');
  assert.equal(age(snapshot.observedOn, snapshot.observedOn), 'current');
  assert.equal(registryBaseline(studies, snapshot.statuses, {}).seeded, 9);
  for (const id of Object.keys(snapshot.statuses)) {
    assert.ok(studies.some(r => r.id.toUpperCase() === id && r.url.endsWith('/' + id)));
  }
});

import { reviewedCorrection, reviews } from '../scripts/correction-reviews.mjs';

it('recognises only reviewed correction identities in their original scope', () => {
  for (const r of reviews) {
    const event = { state: 'notice', source: 'PubMed', kind: 'ErratumIn', notice: r.correctionPmid };
    const same = () => r.scope;
    assert.ok(reviewedCorrection(r, event, same));
    assert.ok(reviewedCorrection(r, {state:'notice', source:'Crossref', kind:'correction', notice:r.correctionDoi}, same));
    assert.equal(reviewedCorrection(r, event, () => 'changed'), false);
    assert.equal(reviewedCorrection({...r, doi: 'changed'}, event, same), false);
    for (const change of [{kind:'RetractionIn'}, {kind:'ExpressionOfConcernIn'}, {notice:'999'}, {notice:null}, {source:'other'}])
      assert.equal(reviewedCorrection(r, {...event, ...change}, same), false);
  }
});

const paper = { id: 'paper', pmid: '123', url: 'https://doi.org/10.1234/example#section',
  verified: true, verifiedOn: new Date().toISOString().slice(0, 10) };
const pmUrl = 'https://pubmed.ncbi.nlm.nih.gov/123/';
const noop = () => {};

it('only numeric PMIDs generate an independent record link', () => {
  assert.equal(alternateRecord(paper), pmUrl);
  assert.equal(alternateRecord({ ...paper, url: pmUrl }), 'https://europepmc.org/article/MED/123');
  assert.equal(alternateRecord({ ...paper, pmid: '../other' }), undefined);
});

it('offline inventory and healthy originals never trigger fallback requests', async () => {
  const { continuity } = await checkSources([paper], true, assert.fail, assert.fail, noop);
  assert.equal(continuity.eligible, 1);
  const { results } = await checkSources([paper], false, assert.fail, url => {
    assert.equal(url, paper.url);
    return { state: 'reachable' };
  }, noop);
  assert.equal(results.size, 1);
});

it('alternate responses never clear missing originals or trigger archive requests', async () => {
  const calls = [], issues = [];
  const { continuity } = await checkSources([paper, { ...paper, id: 'other', pmid: null }],
    false, (_, issue) => issues.push(issue), url => {
      calls.push(url);
      return { state: url === pmUrl ? 'reachable' : 'missing' };
    }, noop);
  assert.deepEqual(calls, [paper.url, pmUrl]);
  assert.deepEqual(issues.map(i => i.state), ['missing', 'missing']);
  assert.equal(issues[0].alternative.url, pmUrl);
  assert.equal(issues[1].alternative, undefined);
  assert.equal(issues[1].archiveLookup, 'https://web.archive.org/web/*/https://doi.org/10.1234/example');
  assert.deepEqual(continuity, { eligible: 1, attempted: 1, responded: 1, withoutAlternative: 1 });
});

it('uses exact registry, patent and Federal Register document identifiers', () => {
  const trial = { type: 'trial', id: 'nct00979745', url: 'https://clinicaltrials.gov/study/NCT00979745' };
  assert.equal(alternateRecord(trial), 'https://clinicaltrials.gov/api/v2/studies/NCT00979745');
  assert.equal(alternateRecord({ ...trial, id: 'nct01605136' }), undefined);
  const patent = { type: 'patent', id: 'patent-4457864',
    url: 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4457864' };
  assert.equal(alternateRecord(patent), 'https://patents.google.com/patent/US4457864A/en');
  assert.equal(alternateRecord({ ...patent, id: 'patent-4866038' }), undefined);
  const url = 'https://www.govinfo.gov/content/pkg/FR-2016-11-14/html/2016-27244.htm';
  assert.equal(alternateRecord({ url }), 'https://www.federalregister.gov/d/2016-27244');
  assert.equal(alternateRecord({ url: url.replace('govinfo.gov', 'example.org') }), undefined);
});

it('binds reviewed routes to the exact citation and original URL', () => {
  assert.equal(new Set(routes.map(r => r.id)).size, routes.length);
  for (const route of routes) {
    const record = { id: route.id, url: route.original };
    assert.equal(alternateRecord(record), route.url);
    assert.equal(alternateRecord({ ...record, id: 'other' }), undefined);
    assert.equal(alternateRecord({ ...record, url: record.url + '?edition=2' }), undefined);
    assert.equal(new URL(route.url).protocol, 'https:');
    assert.notEqual(route.original, route.url);
    assert.ok(['document', 'record', 'index'].includes(route.kind));
    assert.ok(route.match.trim());
  }
});

it('keeps a restricted document open when its publication index responds', async () => {
  const route = routes.find(r => r.kind === 'index');
  const record = { ...paper, id: route.id, url: route.original, pmid: null };
  const issues = [];
  await checkSources([record], false, (_, issue) => issues.push(issue),
    url => ({ state: url === route.url ? 'reachable' : 'restricted' }), noop);
  assert.deepEqual(issues, [{
    state: 'restricted',
    alternative: { url: route.url, kind: 'index', match: route.match, state: 'reachable' },
    archiveLookup: 'https://web.archive.org/web/*/' + route.original,
  }]);
});

it('accepts only exact, dated archive candidates and preserves the query', async () => {
  const url = 'https://example.org/doc?id=123&lang=en';
  const timestamp = '20260221093000';
  const link = 'https://web.archive.org/web/' + timestamp + '/' + url;
  const data = changes => ({ archived_snapshots: { closest: {
    available: true, status: '200', timestamp, url: link.replace(/^https:/, 'http:'), ...changes,
  } } });
  assert.equal(captureFor(url, data({})), link);
  for (const changes of [{ status: '302' }, { available: false }, { url: link + 'x' },
    { url: link.replace('web.archive.org', 'example.org') }, { timestamp: '20260222093000' },
    { timestamp: '20260231093000', url: link.replace(timestamp, '20260231093000') }])
    assert.equal(captureFor(url, data(changes)), undefined);
  const requested = [];
  const { captures, counts } = await captureInventory([{ url }, paper, paper], target => {
    requested.push(target.searchParams.get('url'));
    return requested.length === 1 ? { ok: true, json: () => data({}) } : { status: 429 };
  }, noop);
  assert.deepEqual(requested, [url, paper.url]);
  assert.equal(captures.get(url), link);
  assert.equal(counts.uncertain, 1);
});

it('checks reviewed captures after live routes and counts each citation once', async () => {
  const records = archivedSources.map(({ id, original }) => ({ ...paper, id, url: original, pmid: null }));
  const issues = [];
  const { continuity, results } = await checkSources(records, false, (_, issue) => issues.push(issue),
    url => ({ state: url.startsWith('https://web.archive.org/web/') ? 'reachable' : 'restricted' }), noop);
  assert.equal(issues.length, 4);
  assert.equal(results.size, 9);
  assert.deepEqual(continuity, { eligible: 4, attempted: 4, responded: 4, withoutAlternative: 0 });
  for (const [i, record] of records.entries()) {
    assert.equal(issues[i].state, 'restricted');
    assert.equal(issues[i].archive.state, 'reachable');
    assert.equal(archivedSource({ ...record, url: record.url + '?new' }), undefined);
    const target = issues[i].alternative?.url ?? record.url;
    assert.ok(issues[i].archive.url.endsWith('/' + target));
    assert.equal(issues[i].archive.date.replaceAll('-', ''), archivedSources[i].timestamp.slice(0, 8));
  }
});
