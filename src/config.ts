/** Site-wide settings. Entries marked OWNER are decisions for the site owner. */
export interface Author { name: string; credential: string; url?: string }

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
   * OWNER: byline. Leave undefined to show none. Do not claim medical review here
   * unless it has happened.
   */
  author: undefined as Author | undefined,

  /** TODO(owner): confirm the monitored corrections mailbox before sign-off. */
  corrections: '' as string,
};
