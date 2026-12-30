// A trout farm on a mountain stream: banks of narrow concrete channels, one below the other, through which cold water runs without a stop; the intake above them
//   with its screen, and the hatchery, round tanks under a roof. ESTIMATED: all sizes; the water runs from the back of the farm towards its front.
import { hash, tint } from '../../nature/kit.js';
import { gable, gableEnds, panel } from '../field/parts.js';
import { BLUE, FOAM, POLE, aerator, lines, moved, poles, rect, shoal } from './parts.js';

const CONCRETE = [.62, .62, .58];
const COLD = [.2, .34, .35];
const DARK = [.16, .19, .2];
const WALL = .25;
const RIM = 1.05;
const LEVEL = .78;
const CHANNELS = 4;

export function* raceway(h, { w, d }, { air }) {
  const { far, near, drop, seed } = h;
  const head = .8; // the gutter that feeds the channels
  const wet = d - head;
  const wide = (w - WALL) / CHANNELS;
  const mid = head / 2;
  const cap = tint(CONCRETE, 1.12);
  for (let k = 0; k <= CHANNELS; k++) {
    const outer = k === 0 || k === CHANNELS;
    far.box((k - CHANNELS / 2) * wide, outer ? -drop : .4, mid, WALL, RIM + (outer ? drop : -.4), wet, CONCRETE, { top: cap });
  }
  far.box(0, -drop, d / 2 - WALL / 2, w - 2 * WALL, RIM + drop - .12, WALL, CONCRETE, { top: cap });
  far.box(0, -drop, -d / 2 + head / 2, w, drop + 1.35, head, CONCRETE, { top: cap });
  far.mark(1);
  far.quad(...rect(0, 1.35 + .04, -d / 2 + head / 2, w - .5, head - .35), tint(COLD, 1.25));
  far.mark();
  yield;
  for (let k = 0; k < CHANNELS; k++) {
    const x = (k + .5 - CHANNELS / 2) * wide;
    const free = wide - WALL;
    far.mark(1);
    for (let j = 0; j < 3; j++) far.quad(...rect(x, LEVEL, mid + ((j + .5) / 3 - .5) * wet, free, wet / 3), tint(COLD, .9 + .25 * hash(seed, k, j)));
    far.mark();
    // the water falls in at the head and leaves over the lower wall
    const back = -d / 2 + head + .05;
    far.quad([x - .5, LEVEL, back + .22], [x + .5, LEVEL, back + .22], [x + .4, 1.36, back], [x - .4, 1.36, back], FOAM);
    far.quad([x - .45, .06, d / 2 + .2], [x + .45, .06, d / 2 + .2], [x + .4, .9, d / 2 + .05], [x - .4, .9, d / 2 + .05], FOAM);
    near.rock(x, LEVEL, back + .7, .7, .06, .5, FOAM, { seed: seed + k, sides: 7, rows: 1, sunk: .2, smooth: true });
    shoal(near, x, mid + .4, free - .5, wet - 3, LEVEL + .03, 12, [.1, .14, .13], seed + k);
    // the screen that keeps the fish in
    const z = d / 2 - 1;
    for (let i = 0; i < 6; i++) near.bar([x + (i / 5 - .5) * (free - .1), LEVEL - .1, z], [x + (i / 5 - .5) * (free - .1), LEVEL + .32, z], .03, .03, 3, DARK);
    near.box(x, LEVEL + .3, z, free, .06, .07, DARK, { bottom: true });
    yield;
  }
  far.box(0, RIM + .01, .6, w, .07, .6, [.5, .44, .34], { bottom: true }); // planks across
  const rim = [];
  for (const a of [-1, 1]) for (const b of [-.5, 0, .5]) rim.push([a * (w / 2 - WALL / 2), mid + b * (wet - .5)]);
  poles(far, rim, RIM - .1, 2.7);
  lines(near, 0, mid, w - WALL, wet - .5, 2.65, 7, 6);
  if (air) for (const k of [0, 2]) moved(h, (k + .5 - CHANNELS / 2) * wide, 3, 0, s => aerator(s, LEVEL, true));
  h.block(0, 0, w, d, RIM);
}

/** Where the stream comes in: a box with a screen and a slide, and the pipe to the channels */
export function* intake(h, { w, d }) {
  const { far, near, drop } = h;
  far.box(0, -drop, -.2, w - .6, drop + 1.1, d - 1, CONCRETE, { top: tint(CONCRETE, 1.1) });
  far.mark(1).quad(...rect(-.5, 1.14, -.2, w - 2, d - 1.6), COLD).mark();
  far.box(1.2, 1.1, -.2, .12, 1, 1, [.3, .42, .5], { bottom: true });
  near.bar([1.2, 2.1, -.2], [1.2, 2.5, -.2], .03, .03, 4, POLE).bar([1.2, 2.45, -.2], [1.2, 2.5, -.2], .22, .22, 8, [.7, .18, .14], 2);
  for (let i = 0; i < 7; i++) near.box(-1.3 + i * .27, 1.1, -.95, .04, .5, .04, DARK);
  near.box(-.5, 1.58, -.95, 1.8, .05, .07, DARK, { bottom: true });
  for (const x of [-1, 0, 1]) far.bar([x, .7, d / 2 - .75], [x, .7, d / 2 - .02], .16, .16, 7, BLUE, 1);
  h.block(0, -.2, w - .6, d - 1, 1.1);
}

export function* hatchery(h, { w, d }) {
  const { far, near, drop, seed } = h;
  const [a, b] = [w / 2 - .8, d / 2 - .8];
  const eaves = 2.7;
  const roof = [[.44, .55, .6], [.6, .63, .62], [.36, .5, .42]][seed % 3];
  const P = [];
  for (const x of [-a, a]) for (const z of [-b, 0, b]) P.push([x, z]);
  poles(far, P, -drop, eaves, .08);
  gable(far, 0, eaves, 0, 2 * a, 2 * b, 1.3, .5, roof, tint(roof, .6));
  gableEnds(far, 0, eaves, 0, 2 * a, 2 * b, 1.3, tint(roof, .85));
  far.box(0, -drop, 0, 2 * a + .6, drop + .06, 2 * b + .6, CONCRETE);
  yield;
  for (const x of [-2, 2]) {
    for (const z of [-3.6, 0, 3.6]) {
      far.bar([x, .06, z], [x, .95, z], 1.35, 1.35, 10, BLUE);
      far.mark(1).bar([x, .7, z], [x, .91, z], 1.3, 1.3, 10, COLD, 1).mark();
      near.bar([x, .91, z], [x, 1.7, z], .03, .03, 4, POLE);
      near.rock(x + .5, .91, z, .3, .06, .3, FOAM, { seed, sides: 6, rows: 1, sunk: .2, smooth: true });
      shoal(near, x, z, 1.5, 1.5, .94, 10, [.12, .15, .13], seed + z);
      h.solid(x, z, 1.2, .95);
    }
    near.bar([x, 1.7, -b], [x, 1.7, b], .05, .05, 5, [.8, .8, .78]);
    yield;
  }
  for (const [x, z] of P) h.solid(x, z, .15, eaves);
  panel(near, 0, b + .06, 0, eaves + .3, 1.2, .5, tint(roof, .5));
}
