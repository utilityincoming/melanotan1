// Public reading list. Keep entries in reverse publication order.
export const dosageGuide = {
  path: '/melanotan-1-dosage-guide/',
  title: 'Melanotan 1 dosage guide: afamelanotide, vial math and the grey market',
  seoTitle: 'Melanotan 1 Dosage Guide | Scenesse Cost and Vial Math',
  description: 'Compare Scenesse costs, afamelanotide trial doses and grey-market 10 mg vial claims. Learn why the FDA has approved no Melanotan 1 dose for tanning.',
  excerpt: 'Why can an implant cost thousands when a vial lists for dollars? Start with what’s inside each one.',
  jump: { id: 'trials', label: 'Go to the human studies' },
  published: '2026-12-29',
  lastChecked: '2026-12-29',
  sources: [
    'fda-label-2024', 'mt-asc-2026', 'tga-melanotan-2025', 'ema-product-information',
    'levine-1991', 'ugwu-1997', 'levine-1999', 'dorr-2004',
    'langendonk-2015', 'hrsa-poison-help', 'ema-assessment-2014', 'dorr-1996',
    'fda-personal-importation', 'scenesse-assistance', 'fda-pharmacy-license',
    'fda-unapproved-drugs',
  ],
};

export const pigmentStudy = {
  path: '/why-pigmentation-outlasts-afamelanotide/',
  title: 'Why pigmentation can outlast measurable afamelanotide',
  seoTitle: 'Why Skin Pigmentation Can Outlast Afamelanotide',
  description: 'A blood test and a skin reading tell different stories. See how afamelanotide triggers pigment production and what two implant studies measured over time.',
  excerpt: 'On page 41, the drug falls below the test’s reach. Four pages later, the skin still shows a change.',
  jump: { id: 'seven-visits', label: 'See the seven study visits' },
  published: '2026-12-29',
  lastChecked: '2026-12-29',
  sources: [
    'ema-assessment-2014', 'fda-label-2024', 'correia-2018', 'hurbain-2018',
    'dorr-2000',
  ],
};

export const costStudy = {
  path: '/scenesse-cost-melanotan-1-price/',
  title: 'Why does a $47,000 implant share a name with a $37 vial?',
  seoTitle: 'Scenesse Cost | The $47,000 Implant and the $37 Vial',
  description: 'What does Scenesse cost? Trace Montana’s fee for one implant, compare a proposed price in England and examine a hypothetical $37 Melanotan 1 listing.',
  excerpt: 'One figure comes from a state fee schedule. The other is an imaginary listing. What would a patient actually pay?',
  jump: { id: 'billing-unit', label: 'Follow the billing code' },
  published: '2026-12-29',
  lastChecked: '2026-12-29',
  sources: [
    'mt-asc-2026', 'fda-label-2024', 'ugwu-1997', 'tga-melanotan-2025',
    'ema-product-information', 'nice-hst27-2023',
    'fda-cgmp-facts', 'fda-orphan-afamelanotide', 'fda-orphan-incentives',
    'langendonk-2015', 'scenesse-assistance',
  ],
};

export const analysisStudy = {
  path: '/peptide-certificate-of-analysis/',
  title: '99% Pure: What a Peptide Certificate of Analysis Actually Proves',
  seoTitle: '99% Pure? How to Read a Peptide Certificate of Analysis',
  description: 'Explore a fictional Melanotan 1 lab report. See what HPLC peak area, identity, peptide content and sterility can tell you about a sample.',
  excerpt: 'One sample. Two results. How can a lab report say 99% on one line and 84% on another?',
  jump: { id: 'lab-report', label: 'Explore the fictional report' },
  published: '2026-12-29',
  lastChecked: '2026-12-29',
  sources: [
    'mccarthy-2023', 'fda-q7-2016', 'hoofnagle-2016', 'fda-sterility-controls',
    'fda-orange-preface', 'fda-label-2024', 'tga-melanotan-2025', 'breindahl-2015', 'wessells-2000',
  ],
};

export const insights = [analysisStudy, costStudy, pigmentStudy, dosageGuide];
export type Insight = (typeof insights)[number];
