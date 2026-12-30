// Public reading list. Keep entries in reverse publication order.
export const dosageGuide = {
  path: '/melanotan-1-dosage-guide/',
  title: 'Melanotan 1 dosage and the 10 mg vial question',
  seoTitle: 'Melanotan 1 Dosage | Scenesse, Trials and 10 mg Vials',
  description: 'What does a 10 mg Melanotan 1 vial mean? Compare the FDA-approved Scenesse implant with early afamelanotide trials and see why no tanning dose follows.',
  excerpt: 'The US label describes a white powder and a solid rod. Which one is inside the amber glass vial?',
  jump: { id: 'trials', label: 'Go to the human studies' },
  published: '2026-12-29',
  lastChecked: '2026-12-29',
  sources: [
    'fda-label-2024', 'tga-melanotan-2025', 'ema-product-information',
    'levine-1991', 'ugwu-1997', 'levine-1999', 'dorr-2004',
    'langendonk-2015', 'dorr-1996',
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

export const insights = [pigmentStudy, dosageGuide];
export type Insight = (typeof insights)[number];
