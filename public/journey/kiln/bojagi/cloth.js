import { imprint } from '../ornament.js';

export const thread = ['#e7ab83', '#97c9bb', '#eed392', '#c5b3d6'];
export const arrows = ['→', '←', '↓', '↑'];

export function swatches(order) {
  const motif = imprint(order, [0, 0, 0]);
  return patch => {
    const n = Math.abs(patch) - 1;
    return thread[Number(motif[(n >> 3) % 3][n % 8])];
  };
}
