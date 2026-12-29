import { spawnSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';

export function notices(doi, data) {
  const work = data.message;
  if (work?.DOI?.toLowerCase() !== doi.toLowerCase()) throw Error('DOI mismatch');
  return (work['updated-by'] ?? []).map(update => ({
    state: 'notice', source: 'Crossref', kind: update.type || 'update', notice: update.DOI,
  }));
}

export function trial(id, data, previous) {
  const protocol = data.protocolSection;
  const status = protocol?.statusModule?.overallStatus;
  if (protocol?.identificationModule?.nctId !== id || typeof status !== 'string' || !/^[A-Z_]+$/.test(status))
    throw Error('Incomplete trial');
  return { status, change: previous && previous !== status
    ? { state: 'trial-change', previous, status } : null };
}

// Parse only the indexed relationships for the original paper. A correction
// notice may itself have a PMID and point back in the opposite direction.
export function pubmed(xml) {
  const result = spawnSync('python', ['-c', `
import sys,json,xml.etree.ElementTree as ET
out = {}
for article in ET.fromstring(sys.stdin.buffer.read()).findall('./PubmedArticle/MedlineCitation'):
    links = []
    for ref in article.findall('./CommentsCorrectionsList/CommentsCorrections'):
        kind = ref.get('RefType')
        if kind in ('RetractionIn','ErratumIn','ExpressionOfConcernIn','CorrectedandRepublishedIn','PartialRetractionIn'):
            links.append(dict(state='notice', source='PubMed', kind=kind, notice=ref.findtext('PMID')))
    if not links and article.findtext('./Article/PublicationTypeList/PublicationType[.="Retracted Publication"]'):
        links.append(dict(state='notice',source='PubMed',kind='Retracted Publication'))
    out[article.findtext('PMID')] = links
print(json.dumps(out))
`], { input: xml, encoding: 'utf8', timeout: 10000 });
  if (result.status !== 0) throw Error('PubMed parse unavailable');
  return JSON.parse(result.stdout);
}

async function metadata(url, xml = false) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'Melanotan1-Editorial/1.0 (+https://melanotan1.com/about/)' } });
  if (!response.ok) throw Error('Metadata unavailable');
  return xml ? response.text() : response.json();
}

// An empty Actions cache must not silently discard the last reviewed snapshot.
export function registryBaseline(records, snapshot, cache) {
  const baseline = {};
  let restored = 0;
  let seeded = 0;
  const valid = value => typeof value === 'string' && /^[A-Z][A-Z_]*$/.test(value);
  for (const record of records) {
    if (record.type !== 'trial') continue;
    const id = record.id.toUpperCase();
    if (!/^NCT\d{8}$/.test(id)) continue;
    if (valid(cache?.[id])) {
      baseline[id] = cache[id];
      restored++;
    } else if (valid(snapshot?.[id])) {
      baseline[id] = snapshot[id];
      seeded++;
    }
  }
  return { baseline, restored, seeded };
}

export async function evidence(records, baseline, report, get = metadata, wait = pause) {
  const next = {};
  const counts = { pubmed: 0, crossref: 0, trials: 0, initial: 0 };
  const indexed = records.filter(r => r.pmid);
  const gap = (r, source) => report(r.id, { state: 'incomplete', source });
  for (let i = 0; i < indexed.length; i += 25) {
    const batch = indexed.slice(i, i + 25);
    const ids = batch.map(r => r.pmid).join(',');
    let entries = {};
    try {
      entries = pubmed(await get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=' + ids, true));
    } catch { /* Count each absent record below. */ }
    for (const r of batch) {
      if (!Array.isArray(entries[r.pmid])) gap(r, 'PubMed');
      else {
        counts.pubmed++;
        for (const item of entries[r.pmid]) report(r.id, item);
      }
    }
    await wait(500);
  }
  for (const r of records) {
    if (r.type === 'paper' && !r.pmid && !r.doi) report(r.id, { state: 'manual-review' });
    if (r.doi) {
      try {
        const data = await get('https://api.crossref.org/works/' + encodeURIComponent(r.doi));
        for (const item of notices(r.doi, data)) report(r.id, item);
        counts.crossref++;
      } catch { gap(r, 'Crossref'); }
      await wait(600);
    }
    if (r.type !== 'trial') continue;
    const id = r.id.toUpperCase();
    if (!/^NCT\d{8}$/.test(id)) { gap(r, 'ClinicalTrials.gov'); continue; }
    try {
      const data = await get('https://clinicaltrials.gov/api/v2/studies/' + id + '?fields=NCTId,OverallStatus');
      const { status, change } = trial(id, data, baseline[id]);
      next[id] = status;
      if (change) report(r.id, change);
      if (!baseline[id]) counts.initial++;
      counts.trials++;
    } catch {
      if (baseline[id]) next[id] = baseline[id];
      gap(r, 'ClinicalTrials.gov');
    }
    await wait(500);
  }
  return { next, counts };
}
