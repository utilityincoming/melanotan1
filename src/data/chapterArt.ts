// Row-major order in scripts/art/chapters.webp. Bind by slug, independent of publication order.
const subjects = [
  ['the-signal', 'a tadpole in rippling water'],
  ['the-arizona-idea', 'a saguaro against sunlit mountains'],
  ['two-substitutions', 'drops suspended from two glass pipettes'],
  ['two-melanotans', 'a straight thread beside a loop of thread'],
  ['a-different-patient', 'an empty chair in light filtered through blinds'],
  ['the-implant', 'a translucent filament casting a shadow'],
  ['approval', 'bands of light across a stack of papers'],
  ['what-came-next', 'a corridor leading to a bright window'],
  ['one-name-two-worlds', 'two doorways, one dark and one sunlit'],
] as const;

export function chapterArt(slug: string) {
  const index = subjects.findIndex(([id]) => id === slug);
  const entry = subjects[index];
  if (!entry) throw new Error('Missing chapter illustration for ' + slug);
  return { index, description: 'AI-generated illustration of ' + entry[1] + '.' };
}

/** Keep the contact sheet gutters outside both the social and index crops. */
export function panel(slug: string, width: number, height: number) {
  const { index } = chapterArt(slug);
  const w = Math.floor(width / 3);
  const h = Math.floor(height / 3);
  return {
    left: (index % 3) * w + 5, top: Math.floor(index / 3) * h + 5,
    width: w - 10, height: h - 10
  };
}
