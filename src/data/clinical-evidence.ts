import { dosageGuide, pigmentStudy } from './insights.ts';

// Years refer to the publication or decision, not the dates of enrollment.
export const clinicalEvidence = [
  {
    year: 1991, label: 'Skin color', title: 'When did skin color change most?',
    people: '28 healthy men with different tanning responses.',
    product: 'Experimental peptide injections or saline.',
    measure: 'Change in skin color over time.',
    finding: 'The largest changes came one to three weeks after treatment ended.',
    limit: 'The peak tells us little about the first visible change or pain relief in people with EPP.',
    sources: ['levine-1991'],
    path: dosageGuide.path + '#onset', link: 'Peak versus onset',
  },
  {
    year: 1997, label: 'Blood', title: 'Did the peptide reach the blood?',
    people: 'Three men who each tried all three routes.',
    product: 'Oral, intravenous and subcutaneous preparations.',
    measure: 'Plasma concentrations after each route.',
    finding: 'The assay detected the peptide after both injection routes. The oral preparation gave no measurable signal.',
    limit: 'Three volunteers cannot tell us how much responses vary across a population.',
    sources: ['ugwu-1997'],
    path: dosageGuide.path + '#trials', link: 'Read the early studies',
  },
  {
    year: 2009, label: 'Light test', title: 'Could patients tolerate more light?',
    people: 'Five people with erythropoietic protoporphyria (EPP).',
    product: 'An experimental sustained-release implant.',
    measure: 'Tolerance of controlled light exposure before and after treatment.',
    finding: 'Participants tolerated more light in the laboratory after treatment.',
    limit: 'The pilot had no placebo group. It could not tell patients how much extra time they could spend outdoors.',
    sources: ['harms-2009'],
    path: '/timeline/#event-epp-pilot', link: 'Find the pilot on the timeline',
  },
  {
    year: 2014, label: 'Implant', title: 'Did pigment outlast the drug signal?',
    people: 'Healthy volunteers in study CUV038, summarized by European regulators.',
    product: 'A single 16 mg afamelanotide implant.',
    measure: 'Plasma samples and pigment measurements at several skin sites.',
    finding: 'By about two weeks the blood test could no longer quantify the drug. Average forehead pigmentation remained above baseline on day 60.',
    limit: 'A reading below the test limit cannot establish that every trace of drug has gone.',
    sources: ['ema-assessment-2014'],
    path: pigmentStudy.path + '#seven-visits', link: 'See the pigment readings',
  },
  {
    year: 2015, label: 'Diaries', title: 'How much time was pain-free?',
    people: 'Adults with EPP in two randomized trials. The figures here are from the US trial.',
    product: 'Afamelanotide implant or placebo implant.',
    measure: 'Total time in direct sunlight on pain-free days over six months.',
    finding: 'The journal reported a median of 69.4 hours with afamelanotide and 40.8 hours with placebo.',
    limit: 'The European trial used a different observation window. Its totals cannot be compared directly with these.',
    sources: ['langendonk-2015'],
    path: '/chapters/approval/#epp-trial-comparison', link: 'Compare the trial reports',
  },
  {
    year: 2019, label: 'Approval', title: 'What did the FDA approve?',
    people: 'Adults with a history of painful reactions to light from EPP.',
    product: 'Scenesse, the 16 mg afamelanotide implant.',
    measure: 'The FDA reviewed evidence for increasing pain-free light exposure.',
    finding: 'The FDA approved this use. For the US trial published in 2015, the label reports median totals of 64.1 hours with Scenesse and 40.5 with placebo.',
    limit: 'These are two reports of one trial. Counting them as separate experiments would double-count the evidence.',
    sources: ['fda-approval-letter-2019', 'fda-label-2019', 'langendonk-2015'],
    path: '/chapters/approval/#the-american-reading', link: 'Read the FDA analysis',
  },
];

export const clinicalSources = [...new Set(clinicalEvidence.flatMap(record => record.sources))];
