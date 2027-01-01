// Chicks and pullets in wire cages and cartons, from the middle of April to September only: see calendar.js on the months in which nobody may bring them.
// ESTIMATED: how many there are and how they are kept.
import { hash } from '../../nature/kit.js';
import { CARD, STEEL, tag, varied } from './parts.js';

const DOWN = [[.95, .82, .3], [.94, .86, .56], [.42, .3, .2]];

function chick(S, x, y, z, k, col, yaw) {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  S.rock(x, y, z, .035 * k, .035 * k, .045 * k, col, { sides: 5, rows: 1, sunk: 0, rough: 0, smooth: true });
  S.rock(x + s * .04 * k, y + .045 * k, z + c * .04 * k, .022 * k, .022 * k, .022 * k, col, { sides: 5, rows: 1, sunk: 0, rough: 0, smooth: true });
  S.tri([x + s * .058 * k + c * .008, y + .065 * k, z + c * .058 * k - s * .008], [x + s * .08 * k, y + .06 * k, z + c * .08 * k], [x + s * .058 * k - c * .008, y + .065 * k, z + c * .058 * k + s * .008], [.9, .5, .16]);
}

export function chicks(h, { goods }) {
  const { far, near, seed, drop, solid } = h;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .85;
    far.box(x, -drop, .1, .7, .08 + drop, .5, CARD, { top: [.8, .74, .6] });
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) near.bar([x + a * .35, .08, .1 + b * .25], [x + a * .35, .42, .1 + b * .25], .01, .01, 3, STEEL);
    for (const y of [.18, .3, .42]) {
      near.bar([x - .35, y, .35], [x + .35, y, .35], .006, .006, 3, STEEL).bar([x - .35, y, -.15], [x + .35, y, -.15], .006, .006, 3, STEEL);
    }
    const n = goods === 2 ? 9 : 4;
    for (let k = 0; k < n; k++) chick(near, x + (hash(seed + i, k, 68) - .5) * .56, .08, .1 + (hash(seed + i, k, 69) - .5) * .38, i === 2 ? 1.7 : 1, varied(DOWN[i === 2 ? 2 : k % 2], seed, k), hash(seed + i, k, 70) * 6.3);
    solid(x, .1, .36, .45);
  }
  near.box(1.2, 0, -.55, .4, .3, .3, [.88, .84, .7]); // feed
  tag(h, '병아리', 0, .62, .42);
}
