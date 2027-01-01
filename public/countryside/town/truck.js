// The one tonne lorry with a flat bed, the working vehicle of the country, and what it carries. General form, no maker.
// Sizes of the usual lorry of this class: 5.1 m long, 1.74 m wide, 1.97 m high, bed 2.8 by 1.6 m. ESTIMATED: all details. +z is the way it drives.
import { hash, tint } from '../../nature/kit.js';
import { DARK, GLASS, LAYER, STEEL, WHITE, face, field, prism, rim, sideField, wheel } from './forms.js';
import { layers } from './goods.js';

const PAINT = [[.9, .9, .88], [.24, .36, .6], [.88, .89, .9], [.62, .66, .68]];
const FLOOR = .84;
const BED = { from: -2.5, to: .42, half: .8, wall: .36 };

function load(h, kind) {
  const { far, near, seed } = h;
  const mid = (BED.from + BED.to) / 2;
  if (kind === 'bags') {
    for (const z of [mid - .85, mid + .15]) {
      far.box(0, FLOOR + .02, z, .98, 1.02, .95, [.88, .88, .84], { taper: .95 });
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) near.bar([a * .42, FLOOR + .95, z + b * .4], [a * .2, FLOOR + 1.3, z + b * .12], .025, .025, 3, [.3, .45, .65]);
    }
  } else if (kind === 'cabbage') {
    // nets of three heads, piled up high and tied with a rope
    far.box(0, FLOOR + .02, mid, 1.5, .8, 2.7, [.6, .72, .42], { taper: .93 });
    for (let i = 0; i < 18; i++) {
      const x = (i % 3 - 1) * .46;
      const z = mid - 1.05 + Math.floor(i / 3) * .42;
      near.rock(x, FLOOR + .8, z, .22, .14, .2, tint([.62, .75, .42], .85 + .3 * hash(seed, i, 61)), { seed: seed + i, sides: 6, rows: 1, sunk: .3, rough: .15, smooth: true, top: [.78, .85, .6] });
    }
  } else if (kind) {
    layers(h, 0, FLOOR + .02, mid - .55, 1.4, 1.5, kind, 4);
  }
}

export function truck(h, { load: kind }) {
  const { far, near, seed } = h;
  const col = PAINT[seed % PAINT.length];
  // cab over the front wheels
  prism(far, [[2.46, .42], [2.52, 1.08], [2.2, 1.93], [.74, 1.97], [.6, .42]], -.85, .85, col);
  const [a, b] = [[2.5 - .04 + LAYER, 1.17], [2.26 + LAYER, 1.8]];
  face(near, [[-.74, a[1], a[0]], [.74, a[1], a[0]], [.68, b[1], b[0]], [-.68, b[1], b[0]]], GLASS, [0, .4, 1]);
  for (const x of [-.85, .85]) {
    const out = x + Math.sign(x) * LAYER;
    face(near, [[out, 1.17, 1.05], [out, 1.17, 2.2], [out, 1.76, 2.02], [out, 1.76, 1.05]], GLASS, [x, 0, 0]);
    near.box(x * 1.13, 1.25, 2.24, .1, .32, .06, DARK, { bottom: true }); // mirror
    near.box(x * .82, .74, 2.49, .28, .15, .07, [.92, .92, .86], { bottom: true }); // lamp
    near.box(x * .9, .8, BED.from - .04, .14, .1, .05, [.75, .16, .12], { bottom: true });
  }
  near.box(0, .4, 2.5, 1.7, .2, .1, [.4, .41, .42], { bottom: true });
  // frame, floor and drop sides of the bed
  far.box(0, .5, -.7, .8, .24, 3.5, DARK);
  far.box(0, FLOOR - .1, (BED.from + BED.to) / 2, 1.72, .1, BED.to - BED.from, tint(STEEL, .8), { bottom: true });
  const wall = [.24, .38, .56];
  for (const e of [-1, 1]) far.box(e * .83, FLOOR, (BED.from + BED.to) / 2, .05, BED.wall, BED.to - BED.from, wall);
  far.box(0, FLOOR, BED.from + .02, 1.62, BED.wall, .05, wall);
  far.box(0, FLOOR, BED.to, 1.62, .95, .06, wall); // rack behind the cab
  for (const e of [-1, 1]) for (const z of [-1.7, -.3]) sideField(near, e * (.855 + LAYER), FLOOR + .02, z, .06, BED.wall - .04, tint(wall, .6));
  for (const x of [-.7, .7]) {
    for (const z of [1.6, -1.45]) {
      wheel(far, x, z, .32, .22, 7);
      rim(near, x, z, .32, .22, .55, [.74, .75, .74]);
    }
  }
  field(near, 0, .52, 2.55 + LAYER, .44, .11, WHITE);
  load(h, kind);
  for (const z of [-2, -1, 0, 1, 2]) h.solid(0, z, .85, 1.9);
}
