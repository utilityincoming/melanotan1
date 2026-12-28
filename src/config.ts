/** Site-wide settings. Entries marked OWNER are decisions for the site owner. */
export const site = {
  name: 'melanotan-1',
  title: 'melanotan-1: the story of afamelanotide',
  description:
    'How a longer-lasting pigment hormone became afamelanotide, an approved medicine for people who cannot tolerate light. A history in nine chapters.',
  url: 'https://melanotan1.com',

  /**
   * OWNER: launch flag. While false, every page is noindex and robots.txt does
   * not advertise the sitemap. Set to true to launch.
   */
  launched: false as boolean,

  /**
   * OWNER: byline. Leave empty to show none. Do not claim medical review here
   * unless it has happened.
   */
  byline: '' as string,

  /** OWNER: address for corrections. Leave empty until one exists. */
  correctionsEmail: '' as string,
};
