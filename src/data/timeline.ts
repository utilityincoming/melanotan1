export interface TimelineEvent {
  /** Permanent fragment identifier; retain when a title or date is corrected. */
  id: string;
  /** ISO date, as precise as the source allows: YYYY, YYYY-MM or YYYY-MM-DD. */
  date: string;
  label: string;
  title: string;
  text: string;
  /** Set when the statement rests on the company's word. */
  companyStatement?: boolean;
  sources: string[];
}

/** Date on which regulatory statements below were last checked. */
export const statusAsOf = '2026-12-28';

export const timeline: TimelineEvent[] = [
  {
    id: 'tadpoles',
    date: '1916-08',
    label: 'August 1916',
    title: 'Tadpoles turn silver',
    text: 'Bennett Allen and Philip Smith independently report that tadpoles lose their dark color when the pituitary gland is removed.',
    sources: ['magner-2014'],
  },
  {
    id: 'alpha-msh-structure',
    date: '1957',
    label: '1957',
    title: 'The structure of α-MSH',
    text: 'J. I. Harris and Aaron Lerner publish the order of amino acids in α-MSH, the hormone behind the color change.',
    sources: ['lerner-1960'],
  },
  {
    id: 'epp-described',
    date: '1961-08-26',
    label: '26 August 1961',
    title: 'A disease of light gets its name',
    text: 'Magnus and colleagues describe erythropoietic protoporphyria (EPP), a disorder in which light causes painful skin reactions.',
    sources: ['magnus-1961', 'minder-2025'],
  },
  {
    id: 'alkali-treatment',
    date: '1971-11-19',
    label: '19 November 1971',
    title: 'A treated hormone, and no single cause',
    text: 'Lande and Lerner report that alkali turns α-MSH into a longer-acting hormone. They cannot tie the effect to any one of its amino acids.',
    sources: ['lande-lerner-1971'],
  },
  {
    id: 'two-substitutions',
    date: '1980-10',
    label: 'October 1980',
    title: 'Two substitutions',
    text: 'Sawyer and colleagues publish [Nle⁴, D-Phe⁷]-α-MSH, the molecule later named afamelanotide. The tests use frog skin, mouse melanoma cells and serum enzymes, not people.',
    sources: ['sawyer-1980'],
  },
  {
    id: 'tanning-patent',
    date: '1986-02-03',
    label: '3 February 1986',
    title: 'Tanning becomes the stated aim',
    text: 'An Arizona group files a patent application for darkening skin without sunlight. It is the earliest document found for this site that names tanning as the purpose.',
    sources: ['patent-4866038'],
  },
  {
    id: 'melanotan-ii',
    date: '1989-12',
    label: 'December 1989',
    title: 'A second molecule',
    text: 'The Arizona group reports short, ring-shaped relatives of melanotan-1. One of them becomes known as melanotan-II, a different molecule with a different history.',
    sources: ['al-obeidi-1989'],
  },
  {
    id: 'tanning-trial',
    date: '1991-11-20',
    label: '20 November 1991',
    title: 'A tanning trial in 28 men',
    text: 'The Arizona group publishes a randomized, placebo-controlled trial. Skin darkened in men given the molecule and not in those given placebo.',
    sources: ['levine-1991'],
  },
  {
    id: 'receptor-discovery',
    date: '1992-08',
    label: 'August and September 1992',
    title: 'The receptor is found',
    text: 'Two groups, in Oregon and in Sweden, separately report the gene for the receptor through which α-MSH acts on pigment cells. It is now called MC1R.',
    sources: ['mountjoy-1992', 'chhajlani-wikberg-1992'],
  },
  {
    id: 'first-epp-study',
    date: '2006-09',
    label: 'September 2006',
    title: 'The first study in EPP',
    text: 'A small study of the implant begins in Zurich. It has five patients and no placebo group, and its authors say that a large trial is needed to confirm the result.',
    sources: ['ema-assessment-2014', 'harms-2009'],
  },
  {
    id: 'orphan-designation',
    date: '2008-05-08',
    label: '8 May 2008',
    title: 'Orphan designation in Europe',
    text: 'The medicine is designated an orphan medicine in the European Union, a status for treatments of rare diseases.',
    sources: ['ema-scenesse'],
  },
  {
    id: 'european-epp-trial',
    date: '2010-01',
    label: 'January 2010 to May 2011',
    title: 'The European trial in EPP',
    text: 'Seventy-four patients enroll in a randomized, placebo-controlled trial. Median pain-free time in direct sunlight over nine months is 6.0 hours with afamelanotide and 0.8 hours with placebo. The afamelanotide group has fewer phototoxic reactions, 77 against 146. European inspectors later find the main results unreliable.',
    sources: ['langendonk-2015', 'nct00979745', 'ema-assessment-2014'],
  },
  {
    id: 'us-epp-trial',
    date: '2012-05',
    label: 'May 2012 to July 2013',
    title: 'The US trial in EPP',
    text: 'Ninety-four patients enroll. Median pain-free time over six months is 69.4 hours with afamelanotide and 40.8 hours with placebo. The number of phototoxic reactions does not differ significantly.',
    sources: ['langendonk-2015', 'nct01605136'],
  },
  {
    id: 'trial-inspection',
    date: '2013-05',
    label: 'May 2013',
    title: 'An inspection faults two trials',
    text: 'An inspection for the European Medicines Agency reports four critical findings on the European trial and an earlier US one. The agency’s committee decides that it cannot rely on either.',
    sources: ['ema-assessment-2014'],
  },
  {
    id: 'divided-recommendation',
    date: '2014-10-23',
    label: '23 October 2014',
    title: 'A divided recommendation',
    text: 'The committee recommends approval by a majority, relying on one US trial. Seven members sign a dissent.',
    sources: ['ema-assessment-2014'],
  },
  {
    id: 'eu-authorization',
    date: '2014-12-22',
    label: '22 December 2014',
    title: 'Authorized in the European Union',
    text: 'The European Commission authorizes Scenesse for EPP under exceptional circumstances, because complete information on its benefits could not be obtained, in part because the disease is rare.',
    sources: ['ema-scenesse'],
  },
  {
    id: 'early-vitiligo-trial',
    date: '2015-01',
    label: 'January 2015',
    title: 'An early success in vitiligo',
    text: 'A randomized, unblinded trial in 55 people reports more return of skin color when afamelanotide is added to narrowband UVB light: 49 percent on average, against 33 percent with light alone.',
    sources: ['lim-2015', 'nct01430195'],
  },
  {
    id: 'epp-trials-published',
    date: '2015-07-02',
    label: '2 July 2015',
    title: 'The two trials are published',
    text: 'The New England Journal of Medicine publishes the European and US trials together. The manufacturer was among the funders.',
    sources: ['langendonk-2015'],
  },
  {
    id: 'eu-marketing',
    date: '2016-06-22',
    label: '22 June 2016',
    title: 'On sale in Europe',
    text: 'Commercial marketing of Scenesse begins in the European Union, 18 months after authorization.',
    sources: ['fda-review-2019'],
  },
  {
    id: 'us-approval',
    date: '2019-10-08',
    label: '8 October 2019',
    title: 'Approved in the United States',
    text: 'The FDA approves Scenesse to increase pain-free light exposure in adults with a history of phototoxic reactions from EPP.',
    sources: ['fda-approval-letter-2019'],
  },
  {
    id: 'australia-approval',
    date: '2020-10-22',
    label: '22 October 2020',
    title: 'Approved in Australia',
    text: 'The Therapeutic Goods Administration approves Scenesse to prevent phototoxicity in adults with EPP. Registration follows on 18 November 2020.',
    sources: ['tga-decision-2020'],
  },
  {
    id: 'programs-suspended',
    date: '2024-11-18',
    label: '18 November 2024',
    title: 'Stroke and XP research suspended',
    text: 'Clinuvel suspends its programs in stroke and xeroderma pigmentosum, an inherited failure to repair sun damage to DNA. It says the pause is temporary.',
    companyStatement: true,
    sources: ['clinuvel-priorities-2024'],
  },
  {
    id: 'canada-approval',
    date: '2026-07-09',
    label: '9 July 2026',
    title: 'Approved in Canada',
    text: 'Health Canada issues a Notice of Compliance for Scenesse. The approved use, preventing phototoxicity in adults with EPP, is given here as the company stated it.',
    companyStatement: true,
    sources: ['health-canada-noc-37875', 'clinuvel-canada-2026'],
  },
  {
    id: 'cuv105-topline',
    date: '2026-12-16',
    label: '16 December 2026',
    title: 'No significant benefit in vitiligo',
    text: 'In sponsor-reported topline data from the CUV105 study, adding afamelanotide to narrowband UVB light shows no statistically significant benefit over the light alone. Afamelanotide is not approved for vitiligo.',
    companyStatement: true,
    sources: ['clinuvel-cuv105-2026'],
  },
];
