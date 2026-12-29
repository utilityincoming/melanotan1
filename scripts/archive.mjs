import { setTimeout as pause } from 'node:timers/promises';

// Accept only the exact original, including scheme and query, at the reported time.
export function captureFor(original, data) {
  const shot = data?.archived_snapshots?.closest;
  if (!shot || shot.available !== true || shot.status !== '200' ||
      typeof shot.timestamp !== 'string' || !/^\d{14}$/.test(shot.timestamp) || typeof shot.url !== 'string') return;
  const iso = shot.timestamp.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6.000Z');
  if (!Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString() !== iso) return;
  const target = 'https://web.archive.org/web/' + shot.timestamp + '/' + original;
  if (shot.url.replace(/^http:/, 'https:') === target) return target;
}

export async function captureInventory(records, request = fetch, wait = pause) {
  const captures = new Map();
  const counts = { checked: 0, exact: 0, unavailable: 0, unmatched: 0, uncertain: 0 };
  for (const { url } of records) {
    counts.checked++;
    try {
      const target = new URL('https://archive.org/wayback/available');
      target.searchParams.set('url', url);
      const response = await request(target, { redirect: 'error', signal: AbortSignal.timeout(8000) });
      if (!response.ok) {
        counts.uncertain++;
        if (response.status === 429) break;
      } else {
        const data = await response.json();
        const match = captureFor(url, data);
        if (match) {
          captures.set(url, match);
          counts.exact++;
        } else if (data?.archived_snapshots?.closest) counts.unmatched++;
        else if (data?.archived_snapshots) counts.unavailable++;
        else counts.uncertain++;
      }
    } catch {
      counts.uncertain++;
    }
    await wait(1200);
  }
  return { captures, counts };
}
