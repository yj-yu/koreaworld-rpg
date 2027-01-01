// What a mast carries: panel aerials of mobile phones on a triangular mount, dishes for the links between masts, whip aerials, the platform, lamps, and the cabinets at
// its foot. ESTIMATED: which of them a mast has, by its kind and look.
import { hash, tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { level } from '../stand.js';
import { lamp, lightsOf } from './aviation.js';
import { CONCRETE, DARK, RAIL, WHITE, ZINC } from './colours.js';
import { NOTE } from './format.js';
import { halfAt } from './lattice.js';
import { handrail } from './round.js';

const UP = [0, 1, 0];
const THIRD = 2 * Math.PI / 3;

/** Three sectors of 120 degrees with two or three panels each, 1.9 m high, tilted by the mount and not here */
function sectors(far, near, y, reach, n) {
  for (const i of [0, 1, 2]) {
    const t = i * THIRD;
    const [s, c] = [Math.sin(t), Math.cos(t)];
    const place = (u, v) => [c * u + s * v, -s * u + c * v];
    const ends = [-1.1, 1.1].map(u => place(u, reach));
    for (const h of [.4, 1.5]) strip(far, [ends[0][0], y + h, ends[0][1]], [ends[1][0], y + h, ends[1][1]], .035, UP, ZINC);
    const [x, z] = place(0, reach);
    strip(near, [0, y + .4, 0], [x, y + .4, z], .04, UP, ZINC);
    strip(near, [0, y + 1.5, 0], [x, y + 1.5, z], .04, UP, ZINC);
    for (let k = 0; k < n; k++) {
      const [a, b] = place((k - (n - 1) / 2) * 2 / Math.max(1, n - 1), reach + .16);
      far.box(a, y, b, .3, 1.9, .14, WHITE, { yaw: t, bottom: true });
      const [p, q] = place((k - (n - 1) / 2) * 2 / Math.max(1, n - 1), reach - .16);
      near.box(p, y + .3, q, .28, .5, .16, tint(ZINC, .9), { yaw: t, bottom: true }); // radio unit
    }
  }
}

/** A drum dish of radius r whose face looks along the direction t, its middle `reach` from the axis */
export function drum(S, y, reach, t, r, colour = WHITE) {
  const [s, c] = [Math.sin(t), Math.cos(t)];
  S.bar([s * (reach - .1), y, c * (reach - .1)], [s * (reach + r * .55), y, c * (reach + r * .55)], r * .8, r, 10, colour, 1);
}

function platform(far, near, y, half) {
  far.box(0, y - .12, 0, half * 2, .12, half * 2, tint(ZINC, .85), { bottom: true });
  handrail(near, [[-half, y, half], [half, y, half], [half, y, -half], [-half, y, -half]], RAIL, { closed: true });
}

/** The top of a mast */
export function* head({ mast }, f, out) {
  const { kind, high, half, look, notes, k } = mast;
  const { far, near } = level(f, out, half);
  const seed = Math.round(mast.x) ^ Math.round(mast.z);
  const at = y => halfAt(mast, y);
  if (kind === 'pole') {
    sectors(far, near, high - 2.4, .75, look % 2 ? 2 : 3);
    if (look % 3 === 0) sectors(far, near, high - 5.6, .7, 2);
    if (look % 4 === 0) drum(far, high - 7.5, .3, look, .35);
  } else {
    const deck = high * (kind === 'guyed' ? .9 : .97);
    if (kind === 'lattice') platform(far, near, deck, at(deck) + .75);
    yield;
    // mobile phones, or a relay on a hill with its dishes towards the next ones
    if (notes & NOTE.mobile || look % 3 === 0) sectors(far, near, high - 2.6 - (kind === 'lattice' ? high * .05 : 0), at(high) + .8, 2);
    const dishes = kind === 'guyed' ? 1 : 2 + look % 3;
    for (let i = 0; i < dishes; i++) {
      const y = high * (.88 - .09 * i);
      drum(far, y, at(y) + .15, hash(seed, i, 41) * 6.28, .6 + .6 * hash(seed, i, 42), tint(WHITE, .9 + .1 * hash(seed, i, 43)));
    }
  }
  yield;
  // aerial and lightning rod on top
  far.bar([0, high - 1, 0], [0, high + (kind === 'pole' ? 1.5 : 3.2), 0], .05, .02, 4, ZINC, 1);
  if (kind !== 'pole') for (const [x, z] of [[-1, 1], [1, -1]]) near.bar([x * .4, high - .5, z * .4], [x * .4, high + 2, z * .4], .03, .03, 3, WHITE, 1);
  for (const y of lightsOf(high)) for (const e of [-1, 1]) lamp(far, e * at(y), y, e * at(y));
}

/** Cabinets with the radio gear on a slab at the foot, inside a fence that is not drawn */
export function* cabinets({ mast }, f, out) {
  const { far, near, high, drop } = level(f, out, .5, .9);
  const tall = 1.7;
  far.box(0, -drop, 0, 1.1, drop + .12, 2.1, CONCRETE[mast.look % 3]);
  for (const e of [-1, 1]) {
    far.box(0, .12, e * .5, .75, tall, .8, tint(WHITE, e > 0 ? .92 : .84), { top: ZINC });
    for (const y of [.5, .8, 1.1]) strip(near, [.39, y, e * .5 - .28], [.39, y, e * .5 + .28], .02, UP, DARK);
  }
  f.solid(out, 0, -.5, .5, tall);
  f.solid(out, 0, .5, .5, high - f.ground(0, .5) + tall);
  yield;
}
