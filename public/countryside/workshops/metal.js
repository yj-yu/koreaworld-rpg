// Yards of small steel and machine works and of scrap dealers: dust collector with a cyclone, pipes and beams in bundles, the bin for turnings, a heap of scrap and pressed bales.
// ESTIMATED: all sizes. Pipes and beams are cut to 4 m here; the full length of 6 m would not fit a small yard.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, LAYER, STEEL, field } from '../town/forms.js';
import { lathe, tray } from '../yard/parts.js';
import { cone, cutEnd } from './round.js';

const RUST = [.46, .27, .17];
const ZINC = [.64, .67, .69];
const TIMBER = [.45, .36, .26];

/** Cyclone on four legs with its fan, the duct to the wall behind it and the drum for the dust */
export function cyclone(h) {
  const { far, near } = h;
  const col = [.56, .63, .66];
  lathe(far, 0, 0, 0, [[.12, 1.3], [.72, 3], [.72, 4.4], [.3, 4.62], [.3, 5.2], [0, 5.25]], 9, col);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) far.bar([a * .72, -h.drop - .1, b * .72], [a * .62, 3.2, b * .62], .05, .05, 4, STEEL);
  for (const y of [1.25, 2.9]) for (const e of [-1, 1]) {
    near.box(0, y, e * .67, 1.35, .07, .06, STEEL, { bottom: true });
    near.box(e * .67, y, 0, .06, .07, 1.35, STEEL, { bottom: true });
  }
  near.bar([0, -h.drop, 0], [0, .85, 0], .3, .3, 9, [.2, .34, .5], 1);
  near.bar([0, .85, 0], [0, 1.34, 0], .13, .13, 6, DARK);
  // in at the side of the head, out of the wall
  far.bar([.5, 4.05, .1], [.5, 4.05, -1.75], .24, .24, 7, tint(col, .9));
  far.box(1.25, -h.drop, .2, .7, 1 + h.drop, .9, [.3, .44, .4]);
  far.bar([1.25, 1, .2], [1.25, 4.9, .2], .17, .17, 6, tint(col, .95));
  far.bar([1.25, 4.9, .2], [.1, 5, 0], .17, .17, 6, tint(col, .95), 2);
  near.bar([1.25, .5, .65], [1.25, .5, .78], .3, .3, 8, DARK, 1);
  h.solid(0, 0, .8, 5);
  h.solid(1.25, .2, .45, 4.5);
}

/** Pipes in three layers on two timbers, lying along z */
export function pipes(h) {
  const { far, near, seed } = h;
  const r = .16;
  const col = hash(seed, 1, 54) < .5 ? ZINC : [.3, .33, .36];
  for (const z of [-1.3, 1.3]) near.box(0, -h.drop, z, 1.9, .1 + h.drop, .12, TIMBER);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5 - row; i++) {
      const x = (i - (4 - row) / 2) * r * 2.04;
      const y = .1 + r + row * r * 1.76;
      const l = 1.95 + hash(seed, row * 5 + i, 55) * .1;
      far.bar([x, y, -l], [x, y, l], r, r, 5, tint(col, .9 + .2 * hash(seed, row * 5 + i, 56)));
      for (const e of [-1, 1]) cutEnd(near, x, y, e * l, 'z', e, r, 5, DARK);
    }
  }
  for (const z of [-1.5, -.5, .5, 1.5]) h.solid(0, z, .7, .95);
}

/** H beams side by side in two layers, along z */
export function beams(h, { rust }) {
  const { far, near } = h;
  const col = rust ? RUST : [.52, .2, .15]; // bare, or in red primer
  for (const z of [-1.3, 1.3]) near.box(0, -h.drop, z, 1.7, .1 + h.drop, .14, TIMBER);
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * .5;
    const y = .1 + (i < 3 ? 0 : .38);
    const c = tint(col, .85 + .08 * (i % 4));
    far.box(x, y, 0, .4, .035, 4, c, { bottom: true });
    far.box(x, y + .035, 0, .04, .23, 4, tint(c, .8));
    far.box(x, y + .265, 0, .4, .035, 4, c, { bottom: true });
    if (i > 2) for (const z of [-1.2, 1.2]) near.box(x, y - .08, z, .42, .08, .1, TIMBER);
  }
  for (const z of [-1.5, -.5, .5, 1.5]) h.solid(0, z, .7, .8);
}

/** Steel bin that a lorry takes away, with turnings or offcuts in it */
export function turnings(h) {
  const { far, near, seed } = h;
  const col = [[.2, .34, .5], [.3, .42, .28], [.6, .34, .14]][seed % 3];
  tray(far, 0, .14, 0, 2.7, 1, 1.4, { flare: 1.08, t: .06, col, inside: tint(col, .6) });
  for (const x of [-.9, .9]) near.box(x, -h.drop, 0, .16, .15 + h.drop, 1.3, DARK);
  for (const x of [-1, -.35, .35, 1]) for (const e of [-1, 1]) near.box(x, .2, e * .755, .09, .9, .06, tint(col, .8), { bottom: true });
  far.rock(0, .86, 0, 1.25, .4, .6, mix(ZINC, RUST, .4), { seed, sides: 8, rows: 1, sunk: .45, rough: .3 });
  for (let i = 0; i < 5; i++) near.bar([-1 + i * .45, .8, -.3], [-.8 + i * .42, 1.35 + .2 * hash(seed, i, 58), .35], .035, .035, 3, i % 2 ? RUST : ZINC, 2);
  for (const x of [-.75, .75]) h.solid(x, 0, .75, 1.25);
}

/** A heap of sorted out iron: sheets, pipes, a drum and old wheels in it */
export function heap(h) {
  const { far, near, seed } = h;
  const y = -h.drop;
  cone(far, -.3, y, 0, 2.5, 1.75 - y, [.38, .31, .27], { seed, sides: 11, rough: .3 });
  cone(far, 1.4, y, .7, 1.4, .95 - y, [.46, .44, .42], { seed: seed + 3, sides: 8, rough: .35 });
  for (let i = 0; i < 16; i++) {
    const q = k => hash(seed + i, k, 59);
    const a = i * 2.4;
    const up = .15 + .75 * q(1);
    const [x, z] = [Math.cos(a) * 1.95 * (1 - .75 * up) - .3, Math.sin(a) * 1.95 * (1 - .75 * up)];
    const top = 1.6 * up;
    const c = [RUST, ZINC, [.24, .38, .54], [.62, .24, .16]][i % 4];
    if (i % 3) near.bar([x, top - .3, z], [x + (q(2) - .5) * 1.4, top + .3 + .3 * q(4), z + (q(3) - .5) * 1.4], .05, .05, 4, c, 2);
    else near.box(x, top - .25, z, .5 + .5 * q(2), .35, .4, c, { yaw: a, bottom: true });
  }
  for (const [x, z, r] of [[-.6, 0, 1.4], [1.3, .6, .9]]) h.solid(x, z, r, 1.2);
}

/** Pressed bales of thin sheet */
export function bales(h) {
  const { far, near, seed } = h;
  for (let i = 0; i < 7; i++) {
    const [x, y] = i < 4 ? [(i - 1.5) * .84, 0] : [(i - 5) * .84, .62];
    const q = hash(seed, i, 60);
    const c = mix(ZINC, [[.62, .3, .2], [.3, .42, .56], RUST][i % 3], .25 + .3 * q);
    far.box(x, y - (y ? 0 : h.drop), (q - .5) * .12, .78, .6 + (y ? 0 : h.drop), .8, c, { yaw: (q - .5) * .1 });
    for (const at of [.12, .34]) field(near, x + (q - .5) * .1, y + at, (q - .5) * .12 + .4 + LAYER, .6, .05, tint(c, .6));
  }
  for (const x of [-1.15, 0, 1.15]) h.solid(x, 0, .55, x ? .6 : 1.2);
}
