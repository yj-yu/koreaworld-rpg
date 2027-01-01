// Larger stores of a yard: logs, loose material between walls, scrap with the machine that turns it, finished cars in rows.
// ESTIMATED: all sizes and colours. Loose material that makes dust is kept behind walls of a third more than its height (Clean Air Conservation Act, Enforcement
//   Rule, table 14, as for building sites), so the heaps stay below the walls.
import { hash, mix, tint } from '../../nature/kit.js';
import { heap } from '../../countryside/works/parts.js';
import { prism } from '../../countryside/town/forms.js';
import { cutEnd } from '../../countryside/workshops/round.js';
import { CONCRETE, DARK, GLASS, RUBBER, RUST, STEEL, WHITE, YELLOW, ZINC, pick } from './colours.js';
import { BUNKER, LOOSE, STALL } from './format.js';

const BARK = [[.38, .29, .22], [.44, .32, .23], [.33, .27, .22]];
const CUT = [.72, .6, .42];

/** Logs across the pile: a body under the ones that are seen, their cut ends in front and behind */
export function* logs(h, { long }) {
  const { far, near, seed, drop } = h;
  const r = .24;
  const half = 1.85;
  const n = Math.floor((long - 1) / (2 * r));
  const layers = 5;
  const bark = pick(BARK, seed, 1);
  const top = .1 + r * 2 + (layers - 1) * r * 1.74;
  const [a, b] = [n * r, (n - layers) * r];
  far.box(0, -drop, 0, n * 2 * r, drop + .1, 3, tint(bark, .6));
  const body = [[-a, .1], [a, .1], [b, top - r * .5], [-b, top - r * .5]];
  for (const e of [-1, 1]) far.quad(...(e > 0 ? body : [...body].reverse()).map(([x, y]) => [x, y, e * (half - .06)]), mix(CUT, bark, .45));
  far.quad([a, .1, half], [a, .1, -half], [b, top, -half], [b, top, half], bark).quad([-a, .1, -half], [-a, .1, half], [-b, top, half], [-b, top, -half], bark);
  yield;
  for (let i = 0; i < n - layers + 1; i += 2) far.bar([(i - (n - layers) / 2) * 2 * r, top - r, -half], [(i - (n - layers) / 2) * 2 * r, top - r, half], 2 * r, 2 * r, 5, tint(bark, .85 + .3 * hash(seed, i, 101)));
  for (let t = 0; t < layers; t++) {
    for (let i = 0; i < n - t; i++) {
      const [x, y] = [(i - (n - t - 1) / 2) * 2 * r, .1 + r + t * r * 1.74];
      const colour = tint(CUT, .8 + .3 * hash(seed + t, i, 102));
      cutEnd(near, x, y, half + .03 + .1 * hash(seed + i, t, 103), 'z', 1, r * .95, 5, colour);
      cutEnd(near, x, y, -half - .03 - .1 * hash(seed + i, t, 104), 'z', -1, r * .95, 5, colour);
    }
    yield;
  }
  h.block(0, 0, long - 1, 2 * half, top);
}

const STUFF = { sand: [.62, .54, .4], stone: [.5, .5, .48], coal: [.13, .13, .14], chips: [.58, .45, .29], cullet: [.42, .52, .46] };

/** Bays between walls of concrete blocks, open to the front */
export function* bunker(h, { n, load }) {
  const { far, near, seed, drop } = h;
  const [long, deep, high] = [n * BUNKER, 6, 2.4];
  far.box(0, -drop, -deep / 2 + .3, long, drop + high, .6, CONCRETE);
  for (let i = 0; i <= n; i++) far.box((i - n / 2) * BUNKER, -drop, .15, .4, drop + high, deep - .5, tint(CONCRETE, .95));
  yield;
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * BUNKER;
    const colour = STUFF[LOOSE[(load + (hash(seed, i, 105) < .4 ? i : 0)) % LOOSE.length]];
    heap(far, u, .1, BUNKER - .5, 5, .8 + 1.1 * hash(seed, i, 106), colour, seed + i, .02);
    for (const y of [.8, 1.6]) near.box(u, y, -deep / 2 + .61, BUNKER, .03, .03, tint(CONCRETE, .6), { bottom: true });
    h.block(u, 0, BUNKER - 1, 4, 1.2);
    yield;
  }
  h.block(0, -deep / 2 + .3, long, .6, high);
  for (let i = 0; i <= n; i++) h.block((i - n / 2) * BUNKER, .15, .4, deep - .5, high);
}

/** A great heap of sorted iron with sheets and bars sticking out of it */
export function* scrap(h, { long, wide }) {
  const { far, near, seed, drop } = h;
  const high = Math.min(long, wide) * .3;
  const base = mix(RUST, [.36, .34, .32], .6 * hash(seed, 1, 107));
  far.box(0, -drop, 0, long * .94, drop + .05, wide * .94, tint(base, .7));
  heap(far, 0, 0, long * .96, wide * .96, high, base, seed);
  yield;
  for (let i = 0; i < 46; i++) {
    const q = k => hash(seed + i, k, 108);
    const [a, b] = [q(1) * 1.7 - .85, q(2) * 1.7 - .85];
    const y = high * (1 - Math.max(Math.abs(a), Math.abs(b)) ** 1.6) * .85;
    const [x, z] = [a * long / 2, b * wide / 2];
    const colour = [RUST, ZINC, [.24, .34, .46], [.5, .22, .17], STEEL][i % 5];
    const S = i < 14 ? far : near;
    if (i % 3) S.box(x, y - .1, z, .5 + 1.1 * q(3), .12 + .3 * q(4), .4 + .6 * q(5), tint(colour, .8 + .3 * q(6)), { yaw: 6 * q(7), taper: .8 });
    else S.bar([x, y - .2, z], [x + (q(3) - .5) * 1.6, y + .3 + .6 * q(4), z + (q(5) - .5) * 1.6], .05, .05, 4, colour, 2);
    if (i % 12 === 11) yield;
  }
  h.block(0, 0, long * .8, wide * .8, high);
}

/** Material handler: a high cab on a short body, a bent arm and a grab of claws that hangs from it. It stands still */
export function* grab(h) {
  const { far, near, drop } = h;
  const colour = h.look & 1 ? YELLOW : [.62, .33, .15];
  for (const e of [-1, 1]) far.box(e * 1.15, -drop, -2.2, .55, drop + .8, 3.8, DARK);
  far.box(0, .7, -2.2, 2, .4, 2.4, tint(DARK, 1.6), { bottom: true });
  far.box(0, 1.1, -2.7, 2.6, 1.2, 3, colour, { bottom: true });
  prism(far, [[-1.7, 2.3], [-.2, 2.3], [-.1, 3.2], [-.5, 4], [-1.7, 4]], -1.25, -.2, colour);
  near.quad([-1.2, 2.5, -.12], [-.25, 2.5, -.12], [-.25, 3.3, -.06], [-1.2, 3.3, -.06], GLASS);
  yield;
  const [elbow, tip] = [[.4, 6.2, 1.2], [.4, 4.1, 3.5]];
  far.bar([.4, 1.9, -1.4], elbow, .26, .22, 4, colour).bar(elbow, tip, .2, .14, 4, colour, 1);
  near.bar([.4, 2.2, -.6], [.4, 5, .5], .09, .07, 5, STEEL);
  far.bar(tip, [.4, 2.2, 3.5], .1, .22, 6, DARK);
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * 2 * Math.PI;
    far.bar([.4 + .2 * Math.cos(a), 2.2, 3.5 + .2 * Math.sin(a)], [.4 + .72 * Math.cos(a), 1.5, 3.5 + .72 * Math.sin(a)], .09, .1, 3, STEEL);
    far.bar([.4 + .72 * Math.cos(a), 1.5, 3.5 + .72 * Math.sin(a)], [.4 + .1 * Math.cos(a), .75, 3.5 + .1 * Math.sin(a)], .1, .03, 3, tint(STEEL, .8), 1);
  }
  h.block(0, -2.3, 2.9, 4, 4);
  h.solid(.4, 3.5, .7, 2.4);
}

const CARS = [WHITE, WHITE, [.12, .12, .13], [.5, .51, .52], [.33, .35, .37], [.2, .27, .38], [.45, .15, .13]];

/** Finished cars in close rows, all one way. General forms */
export function* cars(h, { nx, nz }) {
  const { far, near, seed, drop } = h;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const n = j * nx + i;
      if (hash(seed, n, 109) < .06) continue;
      const [x, z] = [(i - (nx - 1) / 2) * STALL[0], (j - (nz - 1) / 2) * STALL[1]];
      const colour = pick(CARS, seed + n, 8);
      const tall = hash(seed, n >> 2, 110) < .5 ? .22 : 0; // half of them are of the higher kind
      far.box(x, .28, z, 1.82, .62 + tall * .5, 4.5, colour, { taper: .96 });
      far.box(x, .88 + tall * .5, z - .25, 1.66, .55 + tall * .4, 2.6, GLASS, { taper: .78, top: colour });
      for (const e of [-1, 1]) for (const v of [-1.35, 1.4]) near.box(x + e * .8, -drop * .5, z + v, .22, .64 + drop * .5, .64, RUBBER);
      for (const e of [-1, 1]) near.box(x + e * .62, .68, z + 2.22, .34, .12, .06, WHITE, { bottom: true });
    }
    h.block(0, (j - (nz - 1) / 2) * STALL[1], nx * STALL[0] - .6, 4.5, 1.5);
    yield;
  }
}
