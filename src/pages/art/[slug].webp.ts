import { chapterImage, publishedArtPaths } from '../../lib/chapterImages.ts';

export const getStaticPaths = publishedArtPaths;
export const GET = chapterImage(360, 160, 80);
