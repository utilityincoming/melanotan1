import { getCollection, type CollectionEntry } from 'astro:content';

export type Chapter = CollectionEntry<'chapters'>;

/** Every chapter in order, drafts included. Use for listing titles only. */
export async function allChapters(): Promise<Chapter[]> {
  return (await getCollection('chapters')).sort((a, b) => a.data.number - b.data.number);
}

/** Chapters that get a page. Drafts are visible in `astro dev` and never in a build. */
export async function visibleChapters(): Promise<Chapter[]> {
  return (await allChapters()).filter((c) => c.data.status === 'published' || import.meta.env.DEV);
}

export const chapterPath = (c: Chapter) => `/chapters/${c.id}/`;

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const longDate = (d: Date) =>
  d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
