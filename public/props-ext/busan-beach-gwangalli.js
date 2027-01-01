// Gwangalli: the rows of straw parasols that stand on the sand all year, and the timber walk to the middle of the beach.
//   Where they stand and how many: read by eye from an aerial view of a winter day (reference only). The district rents them out in
//   summer (Suyeong-gu, 10,000 won in 2025). Shape and height are ESTIMATES.
import { sandWalk, strawParasol } from './busan-beach-parts.js';

/** Rows of parasols [x, z, x, z, count], game metres, from the Namcheon end to the Millak end */
export const STRAW = [
  [188538.6, 268402.9, 188539.7, 268426.7, 6], [188546.6, 268402.9, 188547.7, 268426.7, 6], [188553.6, 268402.9, 188554.7, 268426.7, 6],
  [188554.3, 268445.9, 188554.7, 268461, 4], [188560.2, 268445.9, 188560.6, 268461, 4],
  [188767.3, 267942.4, 188798.8, 267898.6, 10], [188805.6, 267889.6, 188842.3, 267845.6, 10], [188845.6, 267841.2, 188884.2, 267799.3, 10],
  [188943.4, 267738.5, 188973, 267713.2, 7], [188977.7, 267708.8, 188989.1, 267688.9, 5], [189023.6, 267676.7, 189068.3, 267649.7, 9],
];
export const spots = STRAW.flatMap(([a, b, c, d, n]) => Array.from({ length: n }, (_, i) => [a + (c - a) * i / (n - 1), b + (d - b) * i / (n - 1)]));

/** Built into the mesh of the promenade (seaside.js) */
export function* onSand(K, { ground }) {
  let i = 0;
  for (const [x, z] of spots) { K.at(x, ground(x, z), z, 0, () => strawParasol(K, i)); if (++i % 12 === 0) yield; }
  // the walk ends in a short cross piece, where people take their shoes off
  sandWalk(K, ground, [188860.1, 267761.1], [188875.5, 267770.4], 1.8);
  sandWalk(K, ground, [188878.4, 267764.6], [188873.6, 267775.2], 1.8);
}
