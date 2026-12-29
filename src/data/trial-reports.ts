export const reportTypes = {
  paper: 'Journal article',
  company: 'Company announcement',
  registry: 'Registry results',
  missing: 'No results posted',
} as const;

type Report = {
  kind: keyof typeof reportTypes;
  source?: string;
  measure: string;
  finding: string;
};

// Sources selected for this comparison, not a systematic publication search.
export const trialReports: Partial<Record<string, Report>> = {
  nct01430195: {
    kind: 'paper', source: 'lim-2015',
    measure: 'Repigmentation after 168 days of narrowband UVB, with or without afamelanotide.',
    finding: 'The authors reported 48.64% repigmentation with the combination and 33.26% with light alone. The trial was open-label.',
  },
  nct04525157: {
    kind: 'registry',
    measure: 'Change in the Vitiligo Area Scoring Index (VASI) by day 196.',
    finding: 'The median change in total score was -3.70 points among 15 participants. The pooled analysis had no comparison group.',
  },
  nct06109649: {
    kind: 'company', source: 'clinuvel-cuv105-2026',
    measure: 'The proportion of participants whose total Vitiligo Area Scoring Index (VASI) score fell by at least half by day 140.',
    finding: 'In its preliminary CUV105 report, Clinuvel found no statistically significant difference between afamelanotide with narrowband UVB and narrowband UVB alone.',
  },
  nct04704713: {
    kind: 'registry',
    measure: 'Itch severity on a scale from 0 to 10 over 120 days.',
    finding: 'Median scores were 0.25 with afamelanotide and 0.47 with placebo. The registry gives no statistical test for this comparison.',
  },
  nct04425746: {
    kind: 'registry',
    measure: 'The first day free of symptoms after light testing.',
    finding: 'Neither group had usable diary data for this outcome. The registry lists zero participants analysed in each group.',
  },
  nct00829192: {
    kind: 'missing',
    measure: 'The planned comparison was the number of actinic keratoses over 24 months.',
    finding: 'The registration listed 200 planned participants. No results were posted on ClinicalTrials.gov when checked on 29 December 2026.',
  },
  nct05854784: {
    kind: 'registry',
    measure: 'Change in disease severity rated by a clinician at day 168.',
    finding: 'The median score was +2.5 on a scale from -3 to +3, with higher scores indicating improvement. All six participants received afamelanotide.',
  },
};
