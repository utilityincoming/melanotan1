/**
 * The only place citations are defined.
 *
 * `verified` is true only when the source was opened and found to support what
 * the site says about it. `note` records what was read, and any limit on it.
 * The build fails if a published page cites an entry with `verified: false`.
 */
export type ReferenceType = 'paper' | 'trial' | 'regulator' | 'company' | 'patent';

export interface Reference {
  id: string;
  type: ReferenceType;
  title: string;
  authors: string;
  year: number;
  /** Journal, agency or register, for display. */
  source: string;
  url: string;
  doi?: string;
  pmid?: string;
  verified: boolean;
  /** ISO date on which the source was opened; absent when unverified. */
  verifiedOn?: string;
  /** What was read. Shown on the references page. */
  note?: string;
}

const abstractOnly = 'Checked against the abstract, not the full text.';

export const references: Reference[] = [
  {
    id: 'sawyer-1980',
    type: 'paper',
    title:
      '4-Norleucine, 7-D-phenylalanine-alpha-melanocyte-stimulating hormone: a highly potent alpha-melanotropin with ultralong biological activity',
    authors: 'Sawyer TK, Sanfilippo PJ, Hruby VJ, Engel MH, Heward CB, Burnett JB, Hadley ME',
    year: 1980,
    source: 'Proceedings of the National Academy of Sciences 77(10):5754–5758',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC350149',
    doi: '10.1073/pnas.77.10.5754',
    pmid: '6777774',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'Checked against the abstract, not the full text, which is available only as page scans.',
  },
  {
    id: 'lande-lerner-1971',
    type: 'paper',
    title: 'Racemization of alpha-melanotropin',
    authors: 'Lande S, Lerner AB',
    year: 1971,
    source: 'Biochimica et Biophysica Acta 251(2):246–253',
    url: 'https://pubmed.ncbi.nlm.nih.gov/11452390/',
    doi: '10.1016/0005-2795(71)90108-5',
    pmid: '11452390',
    verified: true,
    verifiedOn: '2026-12-28',
    note: abstractOnly,
  },
  {
    id: 'castrucci-1984',
    type: 'paper',
    title: 'Enzymological studies of melanotropins',
    authors: 'Castrucci AM, Hadley ME, Sawyer TK, Hruby VJ',
    year: 1984,
    source: 'Comparative Biochemistry and Physiology B 78(3):519–524',
    url: 'https://pubmed.ncbi.nlm.nih.gov/6332706/',
    doi: '10.1016/0305-0491(84)90090-7',
    pmid: '6332706',
    verified: true,
    verifiedOn: '2026-12-28',
    note: abstractOnly,
  },
  {
    id: 'langendonk-2015',
    type: 'paper',
    title: 'Afamelanotide for Erythropoietic Protoporphyria',
    authors: 'Langendonk JG, Balwani M, Anderson KE, et al.',
    year: 2015,
    source: 'New England Journal of Medicine 373(1):48–59',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4780255',
    doi: '10.1056/NEJMoa1411481',
    pmid: '26132941',
    verified: true,
    verifiedOn: '2026-12-28',
  },
  {
    id: 'todorovic-2016',
    type: 'paper',
    title:
      'Comparative Functional Alanine Positional Scanning of the α-Melanocyte Stimulating Hormone and NDP-Melanocyte Stimulating Hormone Demonstrates Differential Structure-Activity Relationships at the Mouse Melanocortin Receptors',
    authors:
      'Todorovic A, Ericson MD, Palusak RD, Sorensen NB, Wood MS, Xiang Z, Haskell-Luevano C',
    year: 2016,
    source: 'ACS Chemical Neuroscience',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5596636',
    doi: '10.1021/acschemneuro.6b00098',
    pmid: '27135265',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'Source for both full amino-acid sequences.',
  },
  {
    id: 'nct00979745',
    type: 'trial',
    title: 'Phase III Confirmatory Study in Erythropoietic Protoporphyria (EPP)',
    authors: 'Clinuvel Pharmaceuticals Limited (sponsor)',
    year: 2009,
    source: 'ClinicalTrials.gov, NCT00979745',
    url: 'https://clinicaltrials.gov/study/NCT00979745',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'Year is the registered start date. Checked through the registry’s data service.',
  },
  {
    id: 'nct01605136',
    type: 'trial',
    title: 'Phase III Confirmatory Study in Erythropoietic Protoporphyria',
    authors: 'Clinuvel Pharmaceuticals Limited (sponsor)',
    year: 2012,
    source: 'ClinicalTrials.gov, NCT01605136',
    url: 'https://clinicaltrials.gov/study/NCT01605136',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'Year is the registered start date. Checked through the registry’s data service.',
  },
  {
    id: 'ema-scenesse',
    type: 'regulator',
    title: 'Scenesse: European public assessment report',
    authors: 'European Medicines Agency',
    year: 2014,
    source: 'European Medicines Agency',
    url: 'https://www.ema.europa.eu/en/medicines/human/EPAR/scenesse',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'Year is that of the marketing authorisation. The page is updated over time.',
  },
  {
    id: 'ema-assessment-2014',
    type: 'regulator',
    title: 'Scenesse: CHMP assessment report, with divergent position',
    authors: 'European Medicines Agency',
    year: 2014,
    source: 'Committee for Medicinal Products for Human Use, 23 October 2014',
    url: 'https://www.ema.europa.eu/en/documents/assessment-report/scenesse-epar-public-assessment-report_en.pdf',
    verified: true,
    verifiedOn: '2026-12-28',
  },
  {
    id: 'fda-review-2019',
    type: 'regulator',
    title: 'NDA 210797 multi-disciplinary review: Scenesse (afamelanotide)',
    authors: 'US Food and Drug Administration',
    year: 2019,
    source: 'Center for Drug Evaluation and Research, 8 October 2019',
    url: 'https://www.accessdata.fda.gov/drugsatfda_docs/nda/2019/210797Orig1s000MultidisciplineR.pdf',
    verified: true,
    verifiedOn: '2026-12-28',
  },
  {
    id: 'fda-approval-letter-2019',
    type: 'regulator',
    title: 'NDA 210797 approval letter: Scenesse (afamelanotide) implant',
    authors: 'US Food and Drug Administration',
    year: 2019,
    source: 'Drugs@FDA',
    url: 'https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2019/210797Orig1s000ltr.pdf',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'The letter takes effect on its date of signature, 8 October 2019.',
  },
  {
    id: 'fda-label-2019',
    type: 'regulator',
    title: 'Scenesse (afamelanotide) implant: prescribing information, October 2019',
    authors: 'US Food and Drug Administration',
    year: 2019,
    source: 'Drugs@FDA',
    url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210797s000lbl.pdf',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'The first US label. It may not be the current one. Source for the afamelanotide sequence.',
  },
  {
    id: 'fda-snapshot',
    type: 'regulator',
    title: 'Drug Trials Snapshots: Scenesse',
    authors: 'US Food and Drug Administration',
    year: 2019,
    source: 'US Food and Drug Administration',
    url: 'https://www.fda.gov/drugs/drug-approvals-and-databases/drug-trials-snapshots-scenesse',
    verified: false,
    note: 'The page returned “not found” on 28 December 2026.',
  },
  {
    id: 'health-canada-noc-37875',
    type: 'regulator',
    title: 'Notice of Compliance 37875: Scenesse (afamelanotide acetate)',
    authors: 'Health Canada',
    year: 2026,
    source: 'Health Canada Notice of Compliance database',
    url: 'https://health-products.canada.ca/api/notice-of-compliance/noticeofcompliancemain/?id=37875&lang=en&type=json',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'A database record in raw form, dated 9 July 2026. It does not state the approved use.',
  },
  {
    id: 'tga-auspar-2021',
    type: 'regulator',
    title: 'Australian public assessment report: afamelanotide',
    authors: 'Therapeutic Goods Administration',
    year: 2021,
    source: 'Therapeutic Goods Administration',
    url: 'https://www.tga.gov.au/sites/default/files/auspar-afamelanotide-210311.pdf',
    verified: false,
    note: 'The agency’s site refused our request on 28 December 2026. Title and year are as listed in search results.',
  },
  {
    id: 'clinuvel-canada-2026',
    type: 'company',
    title: 'SCENESSE approved for EPP in Canada',
    authors: 'CLINUVEL Pharmaceuticals',
    year: 2026,
    source: 'ASX announcement, 13 July 2026',
    url: 'https://www.clinuvel.com/wp-content/uploads/2026/07/20260713-scenesse-approved-for-epp-in-canada.pdf',
    verified: true,
    verifiedOn: '2026-12-28',
  },
  {
    id: 'clinuvel-cuv105-2026',
    type: 'company',
    title: 'SCENESSE in vitiligo: CUV105 topline results',
    authors: 'CLINUVEL Pharmaceuticals',
    year: 2026,
    source: 'ASX announcement, 16 December 2026',
    url: 'https://www.clinuvel.com/wp-content/uploads/2026/12/20261216-scenesse-in-vitiligo-cuv105-topline-results.pdf',
    verified: true,
    verifiedOn: '2026-12-28',
    note: 'Preliminary, sponsor-reported results.',
  },
];

const byId = new Map(references.map((r) => [r.id, r]));

export function getReference(id: string): Reference {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown reference id "${id}"`);
  return found;
}

/** "Sawyer et al., 1980", or the register's own name for a trial record. */
export function shortName(r: Reference): string {
  if (r.type === 'trial') return r.source;
  if (r.type !== 'paper') return `${r.authors}, ${r.year}`;
  const names = r.authors.split(', ').map((a) => a.replace(/ [A-Z]+$/, ''));
  const who = names.length === 1 ? names[0] : names.length === 2 ? names.join(' and ') : `${names[0]} et al.`;
  return `${who}, ${r.year}`;
}
