import { archivedSource, archivedSources } from '../src/data/archived-sources.ts';
import { captureInventory } from './archive.mjs';
import { reviewedRoute, routes } from './source-routes.mjs';
import { reviewedCorrection } from './correction-reviews.mjs';
import { evidence, registryBaseline } from './evidence.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';

const origin = 'https://melanotan1.com';
const read = path => readFileSync('dist/' + path, 'utf8');
const today = new Date().toISOString().slice(0, 10);

export function age(date, now = today) {
  const valid = /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date;
  if (!valid || date > now) return 'invalid';
  return Date.parse(now) - Date.parse(date) > 180 * 86400000 ? 'stale' : 'current';
}

export function classify(status) {
  if (status === 404 || status === 410) return 'missing';
  if ([401, 403, 429, 451].includes(status)) return 'restricted';
  if (status >= 300 && status < 400) return 'redirect';
  return status >= 200 && status < 300 ? 'reachable' : 'uncertain';
}

// Cross-host redirects are limited to reviewed public publishing endpoints.
const publishers = new Set([
  'link.springer.com', 'onlinelibrary.wiley.com', 'academic.oup.com',
  'linkinghub.elsevier.com', 'www.sciencedirect.com', 'pubs.acs.org',
  'ojrd.biomedcentral.com', 'www.nature.com', 'doi.org',
]);

export async function probe(url, request = fetch, wait = pause) {
  let target = new URL(url);
  const original = target.hostname;
  const hops = [];
  const seen = new Set();
  for (;;) {
    target.hash = '';
    if (target.protocol !== 'https:' || target.username || target.password || target.port ||
        (target.hostname !== original && !publishers.has(target.hostname)))
      return { state: hops.length ? 'unapproved-destination' : 'invalid', hops };
    if (seen.has(target.href) || hops.length > 5) return { state: 'redirect-limit', hops };
    seen.add(target.href);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await request(target, {
          redirect: 'manual', signal: AbortSignal.timeout(10000),
          headers: { 'User-Agent': 'Melanotan1-LinkCheck/1.0 (+https://melanotan1.com/about/)' },
        });
        await response.body?.cancel();
        const { status } = response;
        const state = classify(status);
        if (state === 'redirect') {
          const location = response.headers.get('location');
          if (!location || ![301,302,303,307,308].includes(status)) return { state, status, hops };
          const next = new URL(location, target);
          hops.push({ status, host: next.hostname });
          target = next;
          await wait(600);
          break;
        }
        if (attempt || !['missing','uncertain'].includes(state)) return { state, status, hops };
      } catch {
        if (attempt) return { state: 'uncertain', hops };
      }
      await wait(2000);
    }
  }
}

export function pageIssues(url, expected, live) {
  const issues = [];
  if (!live.includes('<link rel="canonical" href="' + url + '"')) issues.push('canonical');
  if (/name="robots"[^>]*noindex/i.test(live)) issues.push('noindex');
  if (/data-cf-beacon|cloudflareinsights\.com/i.test(live)) issues.push('extra beacon');
  if ((live.match(/<vercel-analytics\b/g) || []).length !== 1) issues.push('analytics loader');
  for (const pattern of [/<title>.*?<\/title>/g, /<meta (?:name="description"|property="og:image") [^>]+>/g,
    /href="#ref-[^"]+"/g, /<p class="checked[^"]*">.*?<\/p>/g]) {
    if (JSON.stringify(expected.match(pattern)) !== JSON.stringify(live.match(pattern))) issues.push(pattern.source);
  }
  return issues;
}

// Never substitute an alternate record for the cited URL.
export function alternateRecord({ url, pmid, type, id }) {
  const route = reviewedRoute({ id, url });
  if (route) return route.url;
  if (type === 'trial' && /^nct\d{8}$/.test(id) &&
      url === 'https://clinicaltrials.gov/study/' + id.toUpperCase())
    return 'https://clinicaltrials.gov/api/v2/studies/' + id.toUpperCase();

  // These two US grants have kind code A. Do not infer it for later grants.
  if (type === 'patent' && /^patent-(4457864|4866038)$/.test(id)) {
    const number = id.slice(7);
    if (url === 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/' + number)
      return 'https://patents.google.com/patent/US' + number + 'A/en';
  }

  const notice = /^https:\/\/www\.govinfo\.gov\/content\/pkg\/FR-\d{4}-\d\d-\d\d\/html\/(\d{4}-\d{5})\.htm$/.exec(url);
  if (notice) return 'https://www.federalregister.gov/d/' + notice[1];

  if (!/^[1-9]\d{0,8}$/.test(String(pmid))) return;
  return new URL(url).hostname === 'pubmed.ncbi.nlm.nih.gov'
    ? 'https://europepmc.org/article/MED/' + pmid
    : 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/';
}

export async function checkSources(records, offline, report, check = probe, wait = pause) {
  const results = new Map();
  const continuity = { eligible: 0, attempted: 0, responded: 0, withoutAlternative: 0 };
  async function lookup(url) {
    if (!results.has(url)) {
      results.set(url, await check(url));
      await wait(600);
    }
    return results.get(url);
  }
  for (const record of records) {
    const state = age(record.verifiedOn);
    if (!record.verified || state !== 'current') report(record.id, 'review verification date');
    const url = alternateRecord(record);
    const archive = archivedSource(record);
    if (url || archive) continuity.eligible++;
    if (offline) continue;
    const result = await lookup(record.url);
    if (result.state === 'reachable') continue;
    const issue = { ...result };
    if (url || archive) continuity.attempted++;
    else continuity.withoutAlternative++;
    if (url) {
      issue.alternative = { url, ...await lookup(url) };
      const route = reviewedRoute(record);
      if (route) Object.assign(issue.alternative, { kind: route.kind, match: route.match });
    }
    if (archive && issue.alternative?.state !== 'reachable') {
      issue.archive = { ...archive, ...await lookup(archive.url) };
    }
    if (issue.alternative?.state === 'reachable' || issue.archive?.state === 'reachable')
      continuity.responded++;
    if (record.url.startsWith('https://')) {
      issue.archiveLookup = 'https://web.archive.org/web/*/' + record.url.split('#')[0];
    }
    report(record.id, issue);
  }
  return { results, continuity };
}

export async function monitor(offline = false) {
  const records = JSON.parse(read('references.json')).references.filter(r => r.referencedIn.length);
  const pages = new Set();
  const findings = [];
  let reviewedSignals = 0;
  const report = (target, issue) => {
    if (issue.state === 'notice' && reviewedCorrection(records.find(r => r.id === target), issue)) {
      reviewedSignals++;
      return;
    }
    findings.push({ target, issue });
  };
  async function production(path, check) {
    const expected = read(path);
    if (offline) return check(expected, expected);
    try {
      const res = await fetch(origin + '/' + path.replace(/index\.html$/, ''), {
        redirect: 'manual', signal: AbortSignal.timeout(15000),
      });
      if (res.status !== 200) return report(path, 'HTTP ' + res.status);
      if (/noindex/i.test(res.headers.get('x-robots-tag') || '')) report(path, 'noindex header');
      check(expected, await res.text());
    } catch { report(path, 'production check incomplete'); }
  }
  for (const file of ['robots.txt', 'sitemap.xml', 'resources.xml']) {
    const expected = read(file);
    if (file.endsWith('.xml')) {
      for (const [, url] of expected.matchAll(/<loc>([^<]+)<\/loc>/g)) {
        const parsed = new URL(url);
        if (parsed.origin !== origin || !parsed.pathname.endsWith('/')) throw Error('Unexpected sitemap URL');
        pages.add(parsed.pathname.slice(1));
      }
    }
    await production(file, (local, live) => {
      if (local.trim() !== live.trim()) report(file, 'differs from build');
    });
  }
  if (!records.length || !pages.size) throw Error('Empty monitor inventory');
  for (const path of pages) {
    await production(path + 'index.html', (local, live) => {
      for (const issue of pageIssues(origin + '/' + path, local, live)) report(path || '/', issue);
    });
    const date = read(path + 'index.html').match(/<p class="checked[^"]*">.*?<time datetime="([^"]+)"/)?.[1];
    if (date || path.startsWith('chapters/')) {
      const state = age(date);
      if (state !== 'current') report(path, state + ' editorial date');
    }
  }
  for (const entry of archivedSources) {
    if (!records.some(r => r.id === entry.id && archivedSource(r)))
      report(entry.id, 'review archived source mapping');
  }
  for (const route of routes) {
    if (!records.some(record => reviewedRoute(record) === route))
      report(route.id, 'review alternate source mapping');
  }
  const { results, continuity } = await checkSources(records, offline, report);
  if (!offline && process.argv.includes('--archives')) {
    // Query the same public inventory regardless of the individual failures.
    const inventory = records.filter(r => reviewedRoute(r) || !alternateRecord(r));
    const { captures, counts } = await captureInventory(inventory);
    console.log('Archive inventory', { total: inventory.length, ...counts });
    for (const { target, issue } of findings) {
      if (!issue.archiveLookup) continue;
      const url = records.find(r => r.id === target)?.url;
      if (captures.has(url)) issue.archiveCandidate = captures.get(url);
    }
  }
  let coverage;
  if (!offline) {
    const path = 'trial-status.json';
    const cache = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
    const snapshot = JSON.parse(readFileSync(new URL('./registry-snapshot.json', import.meta.url), 'utf8'));
    const { baseline, restored, seeded } = registryBaseline(records, snapshot.statuses, cache);
    console.log('Registry baseline', { restored, seeded, snapshotUTC: snapshot.observedOn });
    const { next, counts } = await evidence(records, baseline, report);
    coverage = counts;
    const expected = {
      pubmed: records.filter(r => r.pmid).length,
      crossref: records.filter(r => r.doi).length,
      trials: records.filter(r => r.type === 'trial').length,
    };
    console.log('Expected metadata lookups', expected);
    for (const [service, total] of Object.entries(expected)) {
      if (total && !counts[service]) report(service, 'no metadata coverage');
    }
    writeFileSync(path, JSON.stringify(next, null, 2));
  }
  const redirectsResolved = [...results.values()].filter(r => r.state === 'reachable' && r.hops.length).length;
  const noticeKinds = {};
  const papers = new Set();
  const categories = {};
  for (const f of findings) {
    const key = typeof f.issue === 'string' ? 'integrity' : f.issue.state;
    categories[key] = (categories[key] || 0) + 1;
    if (key === 'notice') {
      papers.add(f.target);
      const kind = String(f.issue.kind).toLowerCase();
      const group = kind.includes('retract') ? 'retraction'
        : kind.includes('concern') ? 'concern'
        : /erratum|correct|corrigendum/.test(kind) ? 'correction' : 'other';
      noticeKinds[group] = (noticeKinds[group] || 0) + 1;
    }
    const record = records.find(r => r.id === f.target);
    if (record) {
      f.url = record.url;
      f.pages = record.referencedIn.map(use => use.path);
    }
  }
  const summary = { continuity, coverage, reviewedSignals, noticeKinds, affectedRecords: papers.size, redirectsResolved, categories, today, offline, pages: pages.size, records: records.length, probes: results.size, exceptions: findings.length };
  console.log(summary);
  if (!offline && !process.argv.includes('--summary-only')) {
    writeFileSync('editorial-report.json', JSON.stringify({ ...summary, findings }, null, 2), { mode: 0o600 });
  }
  if (findings.some(f => typeof f.issue === 'string' || ['missing', 'invalid', 'notice', 'trial-change'].includes(f.issue.state))) process.exitCode = 1;
}

if (import.meta.main) await monitor(process.argv.includes('--offline'));
