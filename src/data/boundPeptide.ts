import { afamelanotide } from './sequences.ts';

// Shared 2D alpha-carbon projection in Å. Origin at His6, x toward Trp9,
// y toward the component of residue 7 perpendicular to x (down on screen).
export const boundPeptide = {
  id: '7F54', receptor: 'MC4R', chain: 'L', resolution: '3.00', sequence: afamelanotide,
  points: [[3.79,-10.81],[4.13,-7.22],[1.59,-6.22],[0.3,-3.11],[0.71,-2.69],[0.0,0.0],[2.54,2.8],[5.99,1.81],[9.15,0.0],[6.9,-2.54],[9.29,-5.45],[13.08,-5.15],[14.43,-6.32]],
};
