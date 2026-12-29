// Manually matched public records. Indexes may change edition.
// Keep the full original URL so a replaced source requires a fresh match.
export const routes = [
  {
    id: 'clinuvel-canada-2026',
    original: 'https://www.clinuvel.com/wp-content/uploads/2026/07/20260713-scenesse-approved-for-epp-in-canada.pdf',
    kind: 'index',
    url: 'https://www.clinuvel.com/2026/07/scenesse-approved-for-epp-in-canada-20260713/',
    match: 'Canada announcement, 13 July 2026',
  },
  {
    id: 'clinuvel-cuv105-2026',
    original: 'https://www.clinuvel.com/wp-content/uploads/2026/12/20261216-scenesse-in-vitiligo-cuv105-topline-results.pdf',
    kind: 'index',
    url: 'https://www.clinuvel.com/2026/12/scenesse-in-vitiligo-cuv105-topline-results-20261216/',
    match: 'CUV105 topline release, 16 December 2026',
  },
  {
    id: 'clinuvel-priorities-2024',
    original: 'https://www.clinuvel.com/wp-content/uploads/2024/11/20241118-clinuvel-prioritises-three-strategic-programs.pdf',
    kind: 'document',
    url: 'https://announcements.asx.com.au/asxpdf/20241118/pdf/06bhj0ttybt3s8.pdf',
    match: 'ASX filing on programme priorities, 18 November 2024',
  },
  {
    id: 'ema-assessment-2014',
    original: 'https://www.ema.europa.eu/en/documents/assessment-report/scenesse-epar-public-assessment-report_en.pdf',
    kind: 'index',
    url: 'https://www.ema.europa.eu/en/medicines/human/EPAR/scenesse',
    match: 'EMA EPAR, public assessment report',
  },
  {
    id: 'health-canada-noc-37875',
    original: 'https://health-products.canada.ca/api/notice-of-compliance/noticeofcompliancemain/?id=37875&lang=en&type=json',
    kind: 'record',
    url: 'https://health-products.canada.ca/noc-ac/nocInfo?lang=eng&no=37875',
    match: 'Notice 37875, DIN 02569825',
  },
  {
    id: 'tga-auspar-2021',
    original: 'https://www.tga.gov.au/resources/auspar/auspar-afamelanotide',
    kind: 'document',
    url: 'https://www.tga.gov.au/sites/default/files/auspar-afamelanotide-210311.pdf',
    match: 'TGA AusPAR for afamelanotide, 2021',
  },
  {
    id: 'pubchem-afamelanotide',
    original: 'https://pubchem.ncbi.nlm.nih.gov/compound/afamelanotide',
    kind: 'record',
    url: 'https://www.guidetopharmacology.org/GRAC/LigandDisplayForward?ligandId=1324',
    match: 'IUPHAR ligand 1324, PubChem CID 16197727',
  },
  {
    id: 'fda-unii-afamelanotide-acetate',
    original: 'https://precision.fda.gov/uniisearch/srs/unii/1XCC161YKC',
    kind: 'record',
    url: 'https://pubchem.ncbi.nlm.nih.gov/compound/133083079',
    match: 'Acetate salt, UNII 1XCC161YKC',
  },
  {
    id: 'clinuvel-annual-2026',
    original: 'https://www.clinuvel.com/wp-content/uploads/2026/08/20260827-clinuvel-digital-appendix-4e-annual-report.pdf',
    kind: 'document',
    url: 'https://cdn.financialreports.eu/financialreports/media/filings/64726/2026/RNS/64726_rns_2026-08-27_1a392eec-b267-45f3-9d08-067faf871391.pdf',
    match: 'CLINUVEL FY2026 annual report, 27 August 2026',
  },
  {
    id: 'health-canada-monograph-2026',
    original: 'https://pdf.hres.ca/dpd_pm/00085313.PDF',
    kind: 'index',
    url: 'https://health-products.canada.ca/dpd-bdpp/info?code=107203&lang=en',
    match: 'DIN 02569825, monograph dated 9 July 2026',
  },
  {
    id: 'mhra-scenesse-list-2026',
    original: 'https://www.gov.uk/csv-preview/6ae8ad15232b813648f3757d/list_of_reference_medicinal_products_data_and_market_exclusivity_expiry_dates.csv',
    kind: 'index',
    url: 'https://www.gov.uk/government/publications/periods-of-data-and-market-exclusivity-for-uk-reference-medicinal-products',
    match: 'MHRA rolling list, check edition before use',
  },
  {
    id: 'israel-health-basket-2021',
    original: 'https://www.gov.il/BlobFolder/policy/mk03-2021/he/files_circulars_mk_mk03_2021.pdf',
    kind: 'index',
    url: 'https://www.gov.il/he/pages/mk03-2021',
    match: 'Health Ministry circular 03/2021',
  },
  {
    id: 'mhra-foi-2021',
    original: 'https://assets.publishing.service.gov.uk/media/67bc97a898ea2db44fadddb1/FOI_21-1237_.pdf',
    kind: 'index',
    url: 'https://www.gov.uk/government/publications/freedom-of-information-responses-from-the-mhra-week-commencing-20-december-2021',
    match: 'MHRA FOI 21/1237',
  },
];

export function reviewedRoute(record) {
  return routes.find(route => route.id === record.id && route.original === record.url);
}
