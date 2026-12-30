interface View {
  label: string;
  text: string;
  sources: string;
}

interface Note {
  chapter: string;
  title: string;
  views: [View, View];
  atlas?: { fragment: string; label: string };
}

// Each view cites records already introduced in the surrounding chapter.
export const notes = {
  pigment: {
    chapter: 'the-signal',
    title: 'One signal, two responses',
    views: [
      { label: 'Frog skin', text: 'In frogs, α-MSH spreads existing pigment packets through a cell. The same packets cover more ground.', sources: 'upadhyay-2024' },
      { label: 'Human cells', text: 'In the laboratory, human pigment cells exposed to α-MSH made more pigment. The dots illustrate the difference in process, without measuring it.', sources: 'abdel-malek-1995' },
    ],
    atlas: { fragment: 'receptor-activity', label: 'Explore the receptors' },
  },
  trial: {
    chapter: 'the-arizona-idea',
    title: 'Inside the 1991 trial',
    views: [
      { label: 'Who took part', text: 'Each dot represents one of the 28 men. All were white, and the study included no women.', sources: 'levine-1991' },
      { label: 'Who knew', text: 'The men received either the study drug or saline. Neither the men nor the researchers knew who received which.', sources: 'levine-1991' },
    ],
  },
  substitutions: {
    chapter: 'two-substitutions',
    title: 'Two changes in a chain of thirteen',
    views: [
      { label: 'Position 4', text: 'Methionine (Met) in α-MSH gives way to norleucine (Nle) in afamelanotide. The other highlighted position is 7.', sources: 'todorovic-2016 fda-label-2019' },
      { label: 'Position 7', text: 'The L form of phenylalanine (Phe) gives way to its mirror form (D-Phe). The other highlighted position is 4.', sources: 'sawyer-1980 fda-label-2019' },
    ],
    atlas: { fragment: 'residues', label: 'Locate all thirteen residues in the Atlas' },
  },
  shape: {
    chapter: 'two-melanotans',
    title: 'Follow the backbone',
    views: [
      { label: 'Melanotan-1', text: 'Thirteen residues form a linear chain. Follow the dots from the first residue to the last. The curve shows connectivity only.', sources: 'fda-label-2019' },
      { label: 'Melanotan-II', text: 'Seven residues form a shorter chain. A bridge between Asp and Lys closes the ring, leaving the first residue outside. This is a connectivity diagram.', sources: 'al-obeidi-1989 dorr-1996' },
    ],
    atlas: { fragment: 'compare-peptides', label: 'Compare the peptides in the Atlas' },
  },
  window: {
    chapter: 'a-different-patient',
    title: 'Light beyond the window',
    views: [
      { label: 'Outdoors', text: 'In EPP, protoporphyrin responds strongly to blue light, part of the visible spectrum. The blue line singles out that part of daylight.', sources: 'minder-2025' },
      { label: 'Behind glass', text: 'Visible light can pass through window glass. People with EPP reported symptoms even behind glass in a British survey.', sources: 'minder-2025 holme-2006' },
    ],
    atlas: { fragment: 'light-mechanisms', label: 'Explore light and the skin' },
  },
  implant: {
    chapter: 'the-implant',
    title: 'Two timelines inside the rod',
    views: [
      { label: 'Drug release', text: 'The orange dots represent afamelanotide leaving the implant. Their number and spacing are illustrative.', sources: 'fda-review-2019' },
      { label: 'Polymer breakdown', text: 'The pale framework represents PLGA. The polymer was still breaking down after most of the drug had left.', sources: 'ema-product-information ema-assessment-2014' },
    ],
  },
  diary: {
    chapter: 'approval',
    title: 'Two different observation periods',
    views: [
      { label: 'Europe', text: 'The European study followed 74 participants for nine months. Each mark shows one month of follow-up. Inspectors later questioned the European data.', sources: 'langendonk-2015 ema-assessment-2014' },
      { label: 'United States', text: '94 patients took part in the six-month US study. Each mark shows one month of follow-up. The marks show study duration, regardless of how much time anyone spent outdoors.', sources: 'langendonk-2015' },
    ],
  },
  cohorts: {
    chapter: 'what-came-next',
    title: 'From cases to a comparison',
    views: [
      { label: '2013 case series', text: 'Four people with vitiligo received the combination treatment. Each dot represents one person. There was no comparison group.', sources: 'grimes-2013' },
      { label: '2015 trial', text: 'Researchers randomly assigned 55 people to light alone or light with afamelanotide. The dots count participants across both groups, regardless of outcome.', sources: 'lim-2015' },
    ],
  },
  identity: {
    chapter: 'one-name-two-worlds',
    title: 'What does the name establish?',
    views: [
      { label: 'Molecule', text: 'Afamelanotide names a particular molecule. A name printed on a vial cannot establish what is inside it.', sources: 'fda-label-2024 tga-melanotan-2025' },
      { label: 'Medicine', text: 'The approval covers a specific implant for a defined use. Its record includes manufacturing specifications and batch testing.', sources: 'ema-assessment-2014 fda-label-2024' },
    ],
    atlas: { fragment: 'identifiers', label: 'Check the substance identifiers' },
  },
} satisfies Record<string, Note>;

export type Topic = keyof typeof notes;
export function visualNote(topic: Topic): Note { return notes[topic]; }

export function chapterTopic(slug: string): Topic {
  const topic = (Object.keys(notes) as Topic[]).find(key => notes[key].chapter === slug);
  if (!topic) throw new Error('Missing illustration for ' + slug);
  return topic;
}
