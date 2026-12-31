/** Site-wide settings. Entries marked OWNER are decisions for the site owner. */
export interface Author { name: string; credential: string; url?: string }

const corrections = process.env.CORRECTIONS_EMAIL?.trim() ?? '';
if (corrections && !/^[^\s@<>?#]+@[^\s@<>?#]+\.[^\s@<>?#]+$/.test(corrections)) {
  throw new Error('CORRECTIONS_EMAIL must contain one mailbox address');
}

export const site = {
  name: 'melanotan-1',
  title: 'melanotan-1: the story of afamelanotide',
  description:
    'How a longer-lasting pigment hormone became afamelanotide, an approved medicine for people who cannot tolerate light. A history in nine chapters.',
  url: 'https://melanotan1.com',

  /**
   * OWNER: require final editorial sign-off checks when true.
   * Indexing is controlled per page, independently of sign-off.
   */
  launched: false as boolean,

  /**
   * OWNER: byline. The owner chose to show none (31 December 2026), and sign-off
   * does not require one. Do not claim medical review here
   * unless it has happened.
   */
  author: undefined as Author | undefined,

  /** Set CORRECTIONS_EMAIL at build time once the mailbox is monitored. */
  corrections,
};
