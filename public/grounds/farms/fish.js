// What stands at a fish farm on land: round tanks under a black shade net for flatfish, as on the coasts of Jeju and Wando, the hut for the feed, pumps.
//   Flatfish (넙치) are reared on land in tanks through which sea water is pumped, in Jeju since the middle of the 1980s (JAKO201129362559260).
// ESTIMATED: tanks of 8 m in rows 10 m apart, their height, the net over them, hut and pumps.
import { tint } from '../../nature/kit.js';
import { CONCRETE, DARK, STEEL, field } from '../../countryside/town/forms.js';
import { gable, gableEnds } from '../../countryside/field/parts.js';
import { face } from '../../countryside/village/forms.js';

const NET = [.13, .14, .14];
const SEA = [.16, .27, .28];
const TANK = [[.3, .42, .5], [.6, .62, .6]];
const PITCH = 10;
const HIGH = 3.4;

export function* tanks(h) {
  const { far, near, look, drop, long, rows } = h;
  const wide = rows * PITCH;
  const n = Math.max(1, Math.round(long / PITCH));
  const colour = TANK[look & 1];
  const at = (i, j) => [((i + .5) / n - .5) * long, ((j + .5) / rows - .5) * wide];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i, j);
      far.bar([x, -drop, z], [x, 1, z], 4, 4, 10, colour);
      far.bar([x, .8, z], [x, .801, z], 3.9, 3.9, 10, SEA, 1);
      near.bar([x, 1, z], [x, 1.09, z], 4.06, 4.06, 14, tint(colour, 1.15));
      near.bar([x, .95, z - 4.3], [x, .95, z - 2.6], .07, .07, 5, DARK, 1);
      h.solid(x, z, 3.4, 1.1);
    }
    yield;
  }
  // the net lies over wires; it lets some light through, so the strips have gaps near by
  const [a, b] = [long / 2 + .5, wide / 2 + .5];
  const m = rows * 2;
  for (let k = 0; k < m; k++) {
    const [v0, v1] = [-b + 2 * b * k / m + .12, -b + 2 * b * (k + 1) / m - .12];
    const y = k % 2 ? [HIGH + .35, HIGH] : [HIGH, HIGH + .35];
    for (const s of [1, -1]) face(far, [[-a, y[0], v0], [a, y[0], v0], [a, y[1], v1], [-a, y[1], v1]], tint(NET, s > 0 ? 1.15 : .8), [0, s, 0]);
  }
  for (const e of [-1, 1]) for (const s of [-1, 1]) face(far, [[-a, 1.5, e * b], [a, 1.5, e * b], [a, HIGH, e * b], [-a, HIGH, e * b]], NET, [0, 0, s]);
  yield;
  for (let i = 0; i <= n; i++) {
    const x = (i / n - .5) * (long + .8);
    for (let j = 0; j <= rows; j++) far.bar([x, -drop, (j / rows - .5) * (wide + .8)], [x, HIGH, (j / rows - .5) * (wide + .8)], .06, .06, 4, STEEL);
  }
}

export function* feedhut(h) {
  const { far, near, look, drop } = h;
  const wall = [[.7, .72, .7], [.42, .52, .56], [.6, .5, .38]][look % 3];
  far.box(0, -drop, 0, 3.8, drop + 2.3, 2.6, wall);
  gable(far, 0, 2.3, 0, 3.8, 2.6, .5, .25, [.33, .4, .45], tint(wall, .7));
  gableEnds(far, 0, 2.3, 0, 3.8, 2.6, .5, wall);
  yield;
  field(near, -.9, 0, 1.34, .9, 1.9, tint(wall, .65));
  field(near, .8, 1.1, 1.34, 1, .7, [.2, .27, .31]);
  for (let k = 0; k < 4; k++) near.box(1.2 + .1 * (k % 2), k * .16, 1.55, .8, .16, .45, tint([.78, .74, .62], .95 + .05 * k)); // bags of feed
  h.block(0, 0, 3.8, 2.6, 2.5);
}

export function* pump(h) {
  const { far, near, look, drop } = h;
  far.box(0, -drop, 0, 1.9, drop + .15, 1.3, CONCRETE);
  far.bar([-.5, .5, 0], [.25, .5, 0], .22, .22, 8, look & 1 ? [.2, .36, .5] : [.3, .42, .32], 2);
  far.bar([.25, .5, 0], [.5, .5, 0], .3, .3, 8, tint(STEEL, .7), 2);
  far.bar([.45, .5, 0], [.45, .5, -.8], .11, .11, 6, DARK, 1);
  near.bar([.4, .5, .1], [.4, 1.15, .1], .09, .09, 6, DARK, 1);
  near.box(-.7, .15, -.45, .4, 1, .25, [.75, .76, .73]);
  yield;
  h.solid(0, 0, .8, 1);
}
