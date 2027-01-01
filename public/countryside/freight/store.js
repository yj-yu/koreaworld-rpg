// A farm store: corrugated steel over the building of the map, a sliding door, light strips and turning ventilators in the roof, sacks and drums beside it.
// ESTIMATED: which building it is, all sizes and colours.
import { hash, tint } from '../../nature/kit.js';
import { gable, gableEnds } from '../field/parts.js';
import { layers } from '../town/goods.js';
import { deck } from '../workshops/stacks.js';
import { ribs } from '../works/mill.js';
import { CONCRETE, STEEL, panel } from '../works/parts.js';

const { PI, max, min } = Math;
const SHEET = [[.6, .64, .64], [.46, .56, .62], [.56, .6, .5], [.7, .68, .62]];
const ROOF = [[.32, .42, .54], [.46, .48, .47], [.5, .3, .24], [.3, .44, .36]];
const SKIN = .22; // metres the sheet stands before the wall of the map

export function* shed(h, { w, d, h: high, front, sign, open }) {
  const { far, near, seed, drop } = h;
  const col = SHEET[seed % 4];
  const roof = ROOF[(seed >> 2) % 4];
  const [W, D] = [w + 2 * SKIN, d + 2 * SKIN];
  const top = high + .15;
  const rise = max(1, min(3.6, D * .17));
  far.box(0, -drop - .3, 0, W, drop + .8, D, tint(CONCRETE, .92));
  far.box(0, .5, 0, W - .06, top - .5, D - .06, col);
  h.sub(0, 0, PI / 2); // gable() runs its ridge along z
  gableEnds(far, 0, top, 0, D - .06, W - .06, rise, tint(col, .94));
  gable(far, 0, top, 0, D, W, rise, .4, roof, tint(roof, .55));
  yield;
  // strips that let the light in, a little over the sheet of the roof, and ventilators on the ridge
  const strips = max(1, Math.floor(W / 7));
  for (let k = 0; k < strips; k++) {
    const z = ((k + .5) / strips - .5) * W;
    for (const e of [-1, 1]) {
      const at = t => [e * D / 2 * t, top + rise * (1 - t) + .13];
      const [[a, p], [b, q]] = [at(.2), at(.8)];
      const P = [[a, p, z - .45], [a, p, z + .45], [b, q, z + .45], [b, q, z - .45]];
      far.quad(...(e > 0 ? P : P.reverse()), [.74, .78, .72]);
    }
    near.bar([0, top + rise, z + 1.4], [0, top + rise + .5, z + 1.4], .24, .24, 8, STEEL);
    near.bar([0, top + rise + .5, z + 1.4], [0, top + rise + .85, z + 1.4], .36, .2, 8, tint(STEEL, 1.15), 2);
  }
  h.sub(0, 0);
  yield;
  const sides = [[D / 2, W], [W / 2, D], [D / 2, W], [W / 2, D]];
  const [reach, long] = sides[front];
  const door = min(4, long * .45);
  const up = min(top - .6, 3.4);
  panel(far, front, reach + .06, 0, 0, door, up, open ? [.13, .12, .11] : tint(col, .66));
  if (open) panel(far, front, reach + .1, door * .8, 0, door * .7, up, tint(col, .66));
  panel(near, front, reach + .13, 0, up, min(long, door * 2.2), .12, STEEL);
  for (const side of [0, 1, 2, 3]) {
    const [r, l] = sides[side];
    ribs(near, side, r, l, .5, side === front ? min(top - .1, up + .7) : top - .15, col, seed);
    yield;
  }
  const letters = [...sign].length;
  const tall = min(.7, long * .7 / letters);
  const g = h.sub(0, 0, front * PI / 2);
  if (top - up > tall + .3) g.text(sign, 0, reach + .16, letters * tall / 2, up + (top - up - tall) / 2 + .08, tall, [.14, .24, .4]);
  else {
    const half = min((long - door) / 4 - .2, letters * .25);
    g.text(sign, -(door + long) / 4, reach + .16, half, top * .55, half * 2 / letters, [.14, .24, .4]);
  }
}

/** Fertiliser and compost on pallets, some under a sheet */
export function* sacks(h, { w }) {
  const n = Math.floor(w / 1.4);
  for (let k = 0; k < n; k++) {
    const x = ((k + .5) / n - .5) * w;
    const q = hash(h.seed, k, 98);
    const high = 4 + Math.floor(q * 5);
    deck(h, x, 0);
    if (q < .25) h.far.box(x, .13, 0, 1.2, high * .16, 1.2, [.2, .36, .52], { taper: .9 });
    else layers(h, x, .15, 0, 1.05, 1.02, q < .6 ? 'compost' : 'fertiliser', high);
    h.solid(x, 0, .58, .15 + high * .16);
    yield;
  }
}

/** Drums and a water tank of plastic */
export function* drums({ far, near, drop, seed, solid }, { w }) {
  far.bar([-w / 2 + .75, -drop, 0], [-w / 2 + .75, 1.25, 0], .62, .62, 10, [.2, .4, .62]);
  far.bar([-w / 2 + .75, 1.25, 0], [-w / 2 + .75, 1.5, 0], .62, .25, 10, [.24, .45, .66], 1);
  solid(-w / 2 + .75, 0, .62, 1.5);
  yield;
  for (let k = 0; k < 4; k++) {
    const [x, z] = [w / 2 - .35 - (k % 2) * .64, (k > 1 ? .33 : -.33)];
    const col = [[.22, .34, .5], [.5, .26, .18], [.3, .42, .32]][Math.floor(hash(seed, k, 99) * 3)];
    far.bar([x, -drop, z], [x, .88, z], .29, .29, 8, col, 1);
    for (const y of [.3, .58]) near.bar([x, y, z], [x, y + .04, z], .31, .31, 8, tint(col, .8));
    solid(x, z, .3, .9);
  }
}
