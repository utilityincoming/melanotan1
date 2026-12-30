// These lines are typeset into the checked-in PNGs by scripts/render-social.mjs.
export const covers = [
  {
    slug: 'atlas', section: 'Structure', art: 'glass',
    lines: ['Molecular', 'atlas'],
    alt: 'AI-generated glass beads on a diagonal.',
  },
  {
    slug: 'timeline', section: 'History', art: 'sonoran',
    lines: ['Timeline'],
    alt: 'AI-generated sunset over the mountains of southern Arizona.',
  },
  {
    slug: 'references', section: 'Sources', art: 'approval',
    lines: ['Reference', 'library'],
    alt: 'AI-generated illustration of light falling across stacked papers.',
  },
  {
    slug: 'about', section: 'Editorial', art: 'a-different-patient',
    lines: ['About', 'this site'],
    alt: 'AI-generated illustration of an empty chair in light filtered through blinds.',
  },
  {
    slug: 'glossary', section: 'Reader’s guide', art: 'alpha',
    lines: ['Glossary'],
    alt: 'The Greek letter alpha inside a vermilion disc.',
  },
  {
    slug: 'insights', section: 'Investigations', art: 'two-substitutions',
    lines: ['Insights'],
    alt: 'AI-generated illustration of two glass pipettes with suspended drops.',
  },
  {
    slug: 'melanotan-1-vs-afamelanotide', section: 'Names & identity', art: 'one-name-two-worlds',
    lines: ['Melanotan-1 and', 'afamelanotide'],
    alt: 'AI-generated illustration of two doorways, one dark and one sunlit.',
  },
  {
    slug: 'peptide-certificate-of-analysis', section: 'Insights', art: 'plate',
    lines: ['99% Pure', 'Reading a COA'],
    alt: 'An illustrative chromatogram with one large peak silhouetted against a vermilion sun.',
  },
  {
    slug: 'scenesse-cost-melanotan-1-price', section: 'Insights', art: 'plate',
    lines: ['The cost of', 'Scenesse'],
    alt: 'An illustrated implant crosses a fee schedule in front of a vermilion sun.',
  },
  {
    slug: 'melanotan-1-dosage-guide', section: 'Insights', art: 'plate',
    lines: ['Melanotan 1', 'dosage guide'],
    alt: 'An illustrated vial against a vermilion disc.',
  },
  {
    slug: 'why-pigmentation-outlasts-afamelanotide', section: 'Insights', art: 'plate',
    lines: ['Why pigmentation', 'can outlast', 'measurable', 'afamelanotide'],
    alt: 'An illustrated sun above waves of pigment.',
  },
];

export function socialCover(pathname: string) {
  const cover = covers.find(c => pathname === '/' + c.slug + '/');
  if (!cover) return undefined;
  return {
    path: '/og/' + cover.slug + '.png',
    alt: 'Melanotan-1. ' + cover.lines.join(' ') + '. ' + cover.alt,
  };
}
