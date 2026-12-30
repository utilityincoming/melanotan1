import { clinicalSources } from '../data/clinical-evidence.ts';
import { insights } from '../data/insights.ts';
import { comparisonSources } from '../data/comparison.ts';
import { atlasSources } from '../data/atlas.ts';
import { references } from '../data/references.ts';
import { timeline } from '../data/timeline.ts';
import { allChapters, chapterPath } from './chapters.ts';
import { usageIndex } from './provenance.ts';

export async function publicSourceUsage() {
  const chapters = (await allChapters()).filter((c) => c.data.status === 'published');
  return usageIndex(references, [
    { path: '/', title: 'Overview', sources: ['sawyer-1980'] },
    ...chapters.map((c) => ({ path: chapterPath(c) + '#sources', title: c.data.title, sources: c.data.sources })),
    { path: '/atlas/#sources', title: 'Molecular atlas', sources: atlasSources },
    { path: '/melanotan-1-vs-afamelanotide/#sources', title: 'Melanotan-1 and afamelanotide', sources: comparisonSources },
    { path: '/insights/#clinical-evidence', title: 'Insights · Compare clinical evidence', sources: clinicalSources },
    ...insights.map(({ path, title, sources }) => ({ path: path + '#sources', title, sources })),
    ...timeline.map((e) => ({ path: '/timeline/#event-' + e.id, title: e.title, sources: e.sources })),
  ]);
}
