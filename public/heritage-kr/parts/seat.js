// What a Buddha sits on and in front of: the eight sided lotus seat (lotus down, drum, lotus up), low round footings, the boat shaped halo stone and
// the round halo behind a head. Units are metres. The usual order of parts is that of ninth century seats; many sites keep only some of them.
import { hash, tint } from '../../nature/kit.js';
import { lotus, turned, worn } from '../stone.js';
import { limb, skin, weathered } from './skin.js';
import { ribbon, circle } from './line.js';
const { PI, cos, sin, min } = Math;

/** Seat of half width r standing at y, h high: 'full', 'low' (one ring of petals), 'block' (a plain stone). Returns the height of its top. */
export function seat(S, near, y, r, h, form, col, seed) {
  const cut = { flat: true, twist: PI / 8 }, top = y + h;
  turned(S, [[r * 1.06, y - .5], [r * 1.02, y + h * .06]], 8, worn(col, seed, 1, .5), cut);
  if (form === 'block') {
    turned(S, [[r * 1.02, y + h * .06], [r * .98, top - .03], [r * .9, top], [0, top]], 8, worn(col, seed, 2), { twist: PI / 8, flat: true });
    return top;
  }
  if (form === 'low') {
    turned(S, [[r * 1.02, y + h * .06], [r * .82, top - .02], [r * .8, top], [0, top]], 12, worn(col, seed, 2), { flat: true });
    lotus(near, y + h * .98, r * .84, 12, -h * .8, r * .16, tint(col, 1.04));
    return top;
  }
  const a = y + h * .3, b = y + h * .62;
  turned(S, [[r * 1.02, y + h * .06], [r * 1, y + h * .14], [r * .66, a]], 8, worn(col, seed, 2), cut);
  turned(S, [[r * .62, a], [r * .6, b]], 8, worn(tint(col, .92), seed, 3), cut);
  turned(S, [[r * .62, b], [r * .9, y + h * .84], [r * .97, top - .02], [r * .9, top], [0, top]], 12, worn(col, seed, 4), { flat: true });
  lotus(near, y + h * .3, r * .7, 12, -h * .2, r * .26, tint(col, 1.04));
  lotus(near, b + h * .02, r * .66, 12, h * .32, r * .28, tint(col, 1.05));
  for (let i = 0; i < 8; i++) { // corner posts of the drum
    const t = i / 8 * 2 * PI + PI / 8, x = sin(t) * r * .62, z = cos(t) * r * .62;
    limb(near, [[x, a, z], [x, b, z]], [.03, .03], 4, tint(col, 1.02), { smooth: false, ends: 'none' });
  }
  return top;
}

// Half width of the boat shape at the share t of its height, from the foot to the tip.
const girth = t => t < .55 ? .74 + .26 * sin(t / .55 * PI / 2) : Math.max(0, cos((t - .55) / .45 * PI / 2)) ** .8;
const boat = (w, h, n) => Array.from({ length: n + 1 }, (_, i) => [w * girth(i / n), h * i / n]);

/** Outline of a halo stone, counter clockwise from the front. broken: the tip is lost. */
export function outline(w, h, { n = 7, broken = 0, seed = 1 } = {}) {
  const half = boat(w, h, n), right = broken ? half.map(([x, y], i) => [x, min(y, h * (1 - broken) - .04 * h * hash(seed, i, 41))]) : half;
  const left = right.slice(0, broken ? undefined : -1).reverse().map(([x, y]) => [-x, y - (broken ? .05 * h : 0)]);
  return [...right, ...left];
}

/** Boat shaped halo stone: its front face at z, foot at y. Rims and small flames are cut into the front. */
export function haloStone(S, near, { y, z, w, h, thick = .16, col, seed, broken = 0, headY, headR, lean = 0 }) {
  const edge = outline(w, h, { broken, seed }), ring = (k, d) => edge.map(([x, v]) => [x * k, y + v * (1 - (1 - k) * .5), z + d - lean * v]);
  skin(S, [ring(.97, -thick), ring(1, -thick * .75), ring(1, -.02), ring(.95, 0)], weathered(tint(col, .95), seed, 4), { ends: 'both' });
  const dark = tint(col, .7), at = (x, v) => z + .012 - lean * (v - y), inner = outline(w * .72, h * .8, { seed });
  if (!broken) ribbon(near, inner.map(([x, v]) => [x, v + y]), .022, dark, { z: at });
  if (!broken) for (const r of [1, 1.35]) ribbon(near, circle(0, headY, headR * r, 14), .022, dark, { closed: true, z: at });
  for (let i = 1; i < 6; i++) for (const e of [-1, 1]) { // flames between the rim and the edge
    const v = h * (.12 + .12 * i), x = e * w * (girth(.16 + .12 * i) * .97 - .1);
    if (!broken) ribbon(near, [[x, y + v], [x + e * w * .05, y + v + h * .035], [x - e * w * .01, y + v + h * .085]], .02, dark, { z: at });
  }
}

/** Round halo behind a head. */
export function disc(S, near, y, z, r, col, seed) {
  const loop = (k, d) => circle(0, y, r * k, 16).map(([x, v]) => [x, v, z + d]);
  skin(S, [loop(1, -.09), loop(1, -.02), loop(.94, 0)], worn(col, seed, 5));
  for (const k of [.78, .5]) ribbon(near, circle(0, y, r * k, 12), .02, tint(col, .72), { closed: true, z: z + .008 });
}
