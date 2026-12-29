import { timeline } from './timeline.ts';

interface Decision {
  region: string;
  event: string;
  authority: string;
  use: string;
  note: string;
  documents: [string, string][];
}

const decisions: Decision[] = [
  {
    region: 'European Union', event: 'eu-authorization', authority: 'European Commission',
    use: 'Prevention of phototoxicity in adults with erythropoietic protoporphyria (EPP).',
    note: 'The Commission granted marketing authorisation under exceptional circumstances.',
    documents: [['ema-scenesse', 'European authorisation'], ['ema-assessment-2014', 'European assessment']],
  },
  {
    region: 'United States', event: 'us-approval', authority: 'Food and Drug Administration',
    use: 'Increased pain-free light exposure for adults with a history of phototoxic reactions from EPP.',
    note: 'The approval letter sets out the indication. The review examines the evidence behind it.',
    documents: [['fda-approval-letter-2019', 'US approval letter'], ['fda-review-2019', 'US review']],
  },
  {
    region: 'Australia', event: 'australia-approval', authority: 'Therapeutic Goods Administration',
    use: 'Prevention of phototoxicity in adults with EPP.',
    note: 'The decision summary and page 6 of the assessment give 22 October. Page 9 gives 26 October 2020. Registration followed on 18 November 2020.',
    documents: [['tga-decision-2020', 'Australian decision'], ['tga-auspar-2021', 'Australian assessment report']],
  },
  {
    region: 'Canada', event: 'canada-approval', authority: 'Health Canada',
    use: 'Increased pain-free light exposure for adults with a history of phototoxic reactions from EPP.',
    note: 'The Notice of Compliance records the date. The product monograph gives the indication.',
    documents: [['health-canada-noc-37875', 'Canadian notice of compliance'], ['health-canada-monograph-2026', 'Canadian product monograph']],
  },
];

export const approvals = decisions.map(decision => {
  const event = timeline.find(item => item.id === decision.event);
  if (!event || !event.sources.includes(decision.documents[0][0]))
    throw new Error('Missing regulatory decision source for ' + decision.region);
  return { ...decision, date: event.date, label: event.label };
});
