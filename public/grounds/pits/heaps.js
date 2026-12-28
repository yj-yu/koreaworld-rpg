// Heaps that lie on the ground as it is: crushed stone by size, rubble of a torn down building, waste under its cover of soil.
//   ESTIMATED: colours, how full they are, what lies in them.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { HEAP } from './format.js';

const TURN = 2 * Math.PI;
// from dust over chippings to rough stone: colour and metres of the pieces seen at its foot
const STONE = [[[.6, .58, .54], .05], [[.55, .54, .52], .09], [[.52, .51, .5], .13], [[.57, .53, .47], .3]];
const SOIL = [.5, .41, .3];
const FRESH = [.42, .4, .38]; // waste pressed flat
const SCRAPS = [[.72, .72, .7], [.25, .33, .45], [.6, .3, .24], [.3, .4, .3], [.16, .16, .17], [.66, .58, .4]];
const BROKEN = [[.62, .61, .58], [.55, .54, .51], [.56, .34, .27]];

/** Rings over the ground from the foot to a tip. shape: heights as shares of high at each ring, from the foot inwards */
function mound(S, f, { r, high, shape, sides, rough, seed }, colour) {
  const n = shape.length;
  const rows = shape.map((h, i) => Array.from({ length: sides }, (_, k) => {
    const a = k / sides * TURN;
    const d = r * (1 - i / n) * (1 - rough * hash(seed, i * sides + k, 31));
    const [u, v] = [d * Math.cos(a), d * Math.sin(a)];
    return [u, f.ground(u, v) + (i ? h * high * (1 - rough * .6 * hash(seed, k, 40 + i)) : -.12), v];
  }));
  const tip = [0, f.ground(0, 0) + high, 0];
  rows.push(Array.from({ length: sides }, () => tip));
  f.zero(S);
  sheet(S, rows, colour, { closed: true });
}

/** Solid as a cross of squares, lower towards the foot */
function block(f, out, r, high) {
  f.solid(out, 0, 0, r * .45, high);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.solid(out, a * r * .6, b * r * .6, r * .28, high * .5);
}

export function* heap({ size, look, seed }, f, out) {
  const [colour, grain] = STONE[look % STONE.length];
  const high = size * HEAP;
  mound(out.far, f, { r: size, high, shape: [0, .3, .64], sides: 14, rough: .06, seed }, (i, j) => tint(colour, .93 + .12 * hash(seed, i * 14 + j, 33)));
  yield;
  // the coarse pieces roll to the foot
  f.zero(out.near);
  for (let k = 0; k < 22; k++) {
    const a = hash(seed, k, 34) * TURN;
    const d = size * (.8 + .16 * hash(seed, k, 35));
    const s = Math.max(.07, grain * (.7 + .8 * hash(seed, k, 36)));
    const [u, v] = [d * Math.cos(a), d * Math.sin(a)];
    out.near.rock(u, f.ground(u, v) + (size - d) * HEAP, v, s, s * .8, s, tint(colour, .85 + .3 * hash(seed, k, 37)), { seed: k, sides: 5, rows: 1, rough: .35 });
  }
  block(f, out, size, high);
}

/** Concrete and brick with bent bars in it */
export function* rubble({ size, seed }, f, out) {
  const high = size * .42;
  const base = BROKEN[seed % 2];
  mound(out.far, f, { r: size, high, shape: [0, .5, .85], sides: 10, rough: .3, seed }, (i, j) => tint(base, .8 + .25 * hash(seed, i * 10 + j, 33)));
  yield;
  for (let k = 0; k < 16; k++) {
    const a = hash(seed, k, 34) * TURN;
    const d = size * .95 * Math.sqrt(hash(seed, k, 35));
    const s = .3 + .5 * hash(seed, k, 36);
    const [u, v] = [d * Math.cos(a), d * Math.sin(a)];
    const S = k < 8 ? out.far : out.near;
    f.zero(S);
    S.box(u, f.ground(u, v) + high * (1 - d / size) * .8 - .1, v, s * 1.5, s * .55, s, tint(BROKEN[k % 3], .85 + .25 * hash(seed, k, 37)), { yaw: a * 3, taper: .85 });
    if (k % 4 === 0) f.zero(out.near).bar([u, f.ground(u, v), v], [u + .35, f.ground(u, v) + high * (1 - d / size) + .6, v + .25], .012, .012, 3, [.42, .27, .2]);
  }
  block(f, out, size, high);
}

/** The day's waste, half of it under soil */
export function* waste({ size, seed }, f, out) {
  const high = size * .22;
  mound(out.far, f, { r: size, high, shape: [0, .75, 1], sides: 14, rough: .12, seed }, (i, j) => tint(j < 6 && i < 2 ? FRESH : SOIL, .84 + .26 * hash(seed, i * 14 + j, 33)));
  yield;
  for (let k = 0; k < 60; k++) {
    const a = (hash(seed, k, 34) * 6 / 14) * TURN;
    const d = size * (.45 + .55 * hash(seed, k, 35));
    const s = .2 + .35 * hash(seed, k, 36);
    const [u, v] = [d * Math.cos(a), d * Math.sin(a)];
    const S = k < 14 ? out.far : out.near;
    f.zero(S);
    S.rock(u, f.ground(u, v) + high * Math.min(1, (1 - d / size) * 2.2) + .05, v, s, s * .5, s * .8, tint(mix(SCRAPS[k % SCRAPS.length], SOIL, .25), .8 + .3 * hash(seed, k, 37)), { seed: k, sides: 5, rows: 1, rough: .5 });
    if (k % 20 === 19) yield;
  }
  block(f, out, size, high);
}
