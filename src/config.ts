/** Site-wide settings. Entries marked OWNER are decisions for the site owner. */
export interface Author { name: string; credential: string; url?: string }

export const site = {
  name: 'melanotan-1',
  title: 'melanotan-1: the story of afamelanotide',
  description:
    'How a longer-lasting pigment hormone became afamelanotide, an approved medicine for people who cannot tolerate light. A history in nine chapters.',
  url: 'https://melanotan1.com',

  /**
   * OWNER: require final editorial sign-off checks when true. Launch approved 2 January 2027.
   * Indexing is controlled per page, independently of sign-off.
   */
  launched: true as boolean,

  /**
   * OWNER: byline. The owner chose to show none (31 December 2026), and sign-off
   * does not require one. Do not claim medical review here
   * unless it has happened.
   */
  author: undefined as Author | undefined,

  /** Public error reports. Opens the form in .github/ISSUE_TEMPLATE/correction.yml. */
  corrections: 'https://github.com/utilityincoming/melanotan1/issues/new?template=correction.yml',
};
