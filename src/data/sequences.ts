/**
 * The two 13-residue peptides, position 1 to 13. Both carry an acetyl group
 * (Ac) at the start and an amide (NH₂) at the end.
 *
 * Checked residue by residue on 2026-12-28 against Todorovic et al. 2016,
 * Figure 1 and Table 1 (both peptides), and section 11 of the 2019 US label
 * (afamelanotide).
 */
export const alphaMsh = [
  'Ser', 'Tyr', 'Ser', 'Met', 'Glu', 'His', 'Phe', 'Arg', 'Trp', 'Gly', 'Lys', 'Pro', 'Val',
] as const;

export const afamelanotide = [
  'Ser', 'Tyr', 'Ser', 'Nle', 'Glu', 'His', 'D-Phe', 'Arg', 'Trp', 'Gly', 'Lys', 'Pro', 'Val',
] as const;

/** Melanotan-II connectivity diagram, sourced in TopologyFigure. */
export const melanotanII = ['Nle', 'Asp', 'His', 'D-Phe', 'Arg', 'Trp', 'Lys'] as const;
