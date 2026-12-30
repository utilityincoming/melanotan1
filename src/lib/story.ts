import type { Chapter } from './chapters.ts';

export function storyParts(chapters: Chapter[]) {
  return [
    { id: 'discovery', title: 'The discovery', start: 1, question: 'What can a tadpole tell us about human skin?' },
    { id: 'turning-point', title: 'A change of course', start: 4, question: 'Who might need a drug that darkens the skin?' },
    { id: 'approval', title: 'Approval and after', start: 7, question: 'What did the trials prove, and where does the evidence end?' },
  ].map((part, i, all) => ({
    ...part,
    entries: chapters.filter(c => c.data.number >= part.start && c.data.number < (all[i + 1]?.start ?? Infinity)),
  })).filter(part => part.entries.length);
}
