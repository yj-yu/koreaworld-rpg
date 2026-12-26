// What belongs to single coasts: heaps of oyster shells and shells on strings, the stone ring of the divers of Jeju, tetrapods. A shape gets (pen, piece): see pen.js.
// Sources
//   tetrapods: a block of 3 t is 1.98 m wide and 1.83 m high, one of 1.5 t 1.57 m wide and 1.47 m high (moulds of betonblock.com/us/products/tetrapods)
//   bulteok: a ring of field stones against the wind on the shore, where the divers change and warm themselves at a fire before and after work
//     (fnnews.com/news/202607031032343516)
// ESTIMATED: size and height of the ring and its gap, the divers' floats, the heaps, the racks for shells.
import { hash, mix, tint } from '../../nature/kit.js';

const SHELL = [.74, .73, .68];
const POLE = [.52, .45, .33];
const BASALT = [.29, .285, .28];
const CONCRETE = [.62, .61, .58];
const ORANGE = [.9, .4, .1];
const { PI, cos, sin, sqrt } = Math;

/** Heap of opened oysters. full: 0 to 1 over the season */
export function mound(pen, { n, full }) {
  if (!pen.spot(0, 0, 0, 2)) return;
  const size = [2 + 1.3 * full, .55 + .6 * full, 1.7 + .9 * full];
  pen.far.rock(0, 0, 0, ...size, SHELL, { seed: n, rough: .2, sunk: .3, sides: 10, rows: 4, top: tint(SHELL, 1.1) });
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4;
    const q = sqrt((i + .5) / 28) * .95;
    const x = cos(a) * q * size[0];
    const z = sin(a) * q * size[2];
    const y = Math.max(.02, size[1] * (.4 + .8 * sqrt(1 - q * q)));
    pen.near.rock(x, y, z, .2, .09, .13 + .1 * hash(n, i), mix(SHELL, i % 4 ? [.95, .94, .9] : [.42, .42, .42], .7), { seed: n + i, rough: .4, sunk: .5, sides: 4, rows: 1 });
  }
  pen.solid(0, 0, size[0] * .72, size[1] * 1.25);
}

/** Scallop and oyster shells threaded on lines over a rail, for the young oysters to settle on */
export function strings(pen, { n }) {
  for (const z of [-.8, .8]) {
    if (!pen.spot(0, z, 0, .5)) continue;
    for (const x of [-2, 0, 2]) {
      pen.far.bar([x, -.25, 0], [x, 1.62, 0], .045, .04, 4, POLE, 1);
      pen.solid(x, 0, .1, 1.6);
    }
    pen.far.bar([-2.15, 1.55, 0], [2.15, 1.55, 0], .035, .035, 4, POLE, 2);
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * .37 + (i % 5 ? 0 : .1);
      const low = .22 + .25 * hash(n, i, z * 10);
      const c = tint(SHELL, .85 + .25 * hash(n, i));
      pen.far.bar([x, low, 0], [x, 1.55, 0], .035, .035, 3, tint(c, .85));
      for (let k = 0; k < 5; k++) {
        const y = low + .1 + k * (1.3 - low) / 5;
        const t = hash(n + i, k) * PI;
        const [u, v] = [cos(t) * .12, sin(t) * .12];
        pen.near.quad([x - u, y - .05, -v], [x + u, y - .03, v], [x + u, y + .06, v], [x - u, y + .04, -v], c);
      }
    }
  }
}

/** Ring of basalt with a gap on the landward side (+z of the piece), a hearth in the middle and flat stones to sit on */
export function bulteok(pen, { n }) {
  const segments = 11;
  for (let i = 1; i < segments; i++) {
    const a = PI / 2 + i / segments * 2 * PI;
    const seaward = (1 - sin(a)) / 2;
    if (!pen.spot(2.3 * cos(a), 2.3 * sin(a), PI / 2 - a, .4)) continue;
    const h = 1 + .45 * seaward + .12 * hash(n, i);
    pen.far.box(0, -.15, 0, 1.36, h + .1, .56, tint(BASALT, .72 + .1 * hash(n, i, 1)), { taper: .9 });
    for (let k = 0; k < 5; k++) {
      const [x, y] = [-.44 + (k % 3) * .43 + .1 * (k > 2), .24 + (k > 2) * .48 + .12 * hash(n, i, k)];
      const s = k & 1 ? 1 : -1;
      pen.near.rock(x, y, s * .22, .25, .2, .17, tint(BASALT, .85 + .45 * hash(n + k, i)), { seed: n + i * 7 + k, rough: .3, sunk: .5, sides: 5, rows: 1 });
    }
    pen.far.rock(.1, h - .06, 0, .5, .17, .3, tint(BASALT, 1.15), { seed: n + i, rough: .35, sunk: .4, sides: 6, rows: 1 });
    for (const x of [-.4, .4]) pen.solid(x, 0, .3, h);
  }
  if (pen.spot(0, 0, 0, .6)) {
    for (let i = 0; i < 6; i++) pen.near.rock(.42 * cos(i * 1.05), 0, .42 * sin(i * 1.05), .16, .13, .13, tint(BASALT, 1.2), { seed: i + n, sunk: .3, sides: 5, rows: 1 });
    pen.far.rock(0, 0, 0, .36, .09, .36, [.2, .19, .18], { seed: n, sunk: .3, sides: 6, rows: 1, top: [.36, .35, .34] });
  }
  for (const a of [.2, 2.6, 4, 5.2]) {
    if (pen.spot(1.35 * cos(a), 1.35 * sin(a), 0, .3)) pen.near.rock(0, 0, 0, .3, .17, .22, tint(BASALT, 1.4), { seed: n + a * 10, rough: .2, sunk: .25, sides: 6, rows: 1 });
  }
}

/** Two sets of a diver: the float to rest on, the hoop with the net bag for the catch, laid down on the stones */
export function tewak(pen, { n }) {
  for (const [x, z] of [[-.45, 0], [.5, .25]]) {
    if (!pen.spot(x, z, n + x * 4, .5)) continue;
    pen.far.rock(0, 0, 0, .17, .15, .17, hash(n, x * 10) < .8 ? ORANGE : [.92, .9, .85], { rough: 0, sunk: 0, sides: 6, rows: 2, smooth: true });
    const hoop = i => [.23 * cos(i * PI / 4), .05 + .05 * sin(i * PI / 4), .4 + .23 * sin(i * PI / 4)];
    for (let i = 0; i < 8; i++) pen.near.bar(hoop(i), hoop(i + 1), .013, .013, 3, [.55, .42, .25]);
    pen.near.rock(0, 0, .43, .2, .06, .22, [.2, .36, .3], { seed: n, rough: .3, sunk: .2, sides: 6, rows: 1 });
  }
}

/** One foot up and three down, or fallen over: tilt turns the block round x, roll round y. Foot of the lowest leg at 0 */
export function tetrapod(pen, { n }) {
  const [reach, thick] = n % 3 ? [1.2, .33] : [.96, .27];
  const tilt = [0, .62, 1.9, 2.5][n % 4];
  const legs = [[0, 1, 0], ...[0, 1, 2].map(i => [cos(i * 2 * PI / 3) * .943, -.333, sin(i * 2 * PI / 3) * .943])]
    .map(([x, y, z]) => [x, y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)]);
  const middle = Math.max(...legs.map(([, y]) => -y * reach + thick * .72 * sqrt(1 - y * y)));
  const c = tint(CONCRETE, .84 + .2 * hash(n, 1));
  for (const [x, y, z] of legs) {
    // the lower legs stay wet and dark
    pen.far.bar([0, middle, 0], [x * reach, middle + y * reach, z * reach], thick, thick * .72, 5, tint(c, y < 0 ? .78 : 1), 1);
  }
  pen.solid(0, 0, .8, middle + .4);
}
