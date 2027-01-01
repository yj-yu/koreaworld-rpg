// A rice mill: a tall shed of corrugated steel over the building of the map, the head of the elevators standing out of its roof, the cyclone that throws out the
// husks, scales and sacks before the door. The large ones that dry and store the rice of a whole district have steel bins beside them.
// ESTIMATED: which building it is, all sizes and colours, what stands beside it. In the weeks of the harvest there is more of everything.
import { hash, mix, tint } from '../../nature/kit.js';
import { gable, gableEnds } from '../field/parts.js';
import { inspection, layers } from '../town/goods.js';
import { truck } from '../town/truck.js';
import { milling, season } from './calendar.js';
import { CONCRETE, DARK, GLASS, STEEL, heap, ladder, panel, rail } from './parts.js';

const { PI, ceil, max, min } = Math;
const SHEET = [[.56, .63, .67], [.5, .58, .5], [.66, .64, .58], [.42, .53, .66]];
const RUST = [.45, .29, .2];
const HUSK = [.76, .63, .36];
const SKIN = .22; // metres the sheet stands before the wall of the map

/** Upright ribs of corrugated sheet on one wall */
export function ribs(S, side, reach, long, y0, y1, col, seed) {
  const n = min(26, ceil(long / 1.1));
  for (let k = 0; k < n; k++) panel(S, side, reach + .04, ((k + .5) / n - .5) * long, y0, .1, y1 - y0, tint(col, .84 + .08 * hash(seed, k, side)));
  for (let k = 0; k < 5; k++) panel(S, side, reach + .05, (hash(seed, k, 31 + side) - .5) * (long - 1.5), y0, .9, .5 + 1.1 * hash(seed, k, 35 + side), mix(col, RUST, .45));
}

/** The shell round the building; its ridge runs along u. h: height of the walls, front: the side with the door */
export function* hall(h, { w, d, h: high, front, sign, big }, env) {
  const { far, near, seed, drop } = h;
  const col = SHEET[seed % SHEET.length];
  const roof = [[.34, .42, .52], [.44, .47, .46], [.5, .32, .26]][(seed >> 2) % 3];
  const [W, D] = [w + 2 * SKIN, d + 2 * SKIN];
  const top = high + .15;
  const rise = max(1.2, min(4.5, D * .2)); // over the low gable the map may have
  const open = milling(env, h.f.z);
  const busy = season(env, h.f.z);
  far.box(0, -drop - .3, 0, W, drop + .65, D, tint(CONCRETE, .9));
  far.box(0, .35, 0, W - .06, top - .35, D - .06, col);
  // gable() runs its ridge along z: draw the roof in a frame turned a quarter
  h.sub(0, 0, PI / 2);
  gableEnds(far, 0, top, 0, D - .06, W - .06, rise, tint(col, .94));
  gable(far, 0, top, 0, D, W, rise, .45, roof, tint(roof, .55));
  yield;
  // monitor along the ridge, open at its sides to let out dust and heat
  const [mw, ml] = [max(1.6, D * .2), W * .5];
  const at = -W * .16; // towards one end; the elevator head stands at the other
  const foot = top + rise * (1 - mw / D) - .3;
  far.box(0, foot, at, mw, 1.5, ml, tint(col, .6));
  gable(far, 0, foot + 1.5, at, mw, ml, .4, .3, roof, tint(roof, .55));
  for (let k = 0; k < 8; k++) for (const side of [1, 3]) panel(near, side, mw / 2 + .04, (side === 1 ? -1 : 1) * at + ((k + .5) / 8 - .5) * ml, foot + .65, ml / 10, .6, DARK);
  yield;
  // head of the elevators: the tallest thing in the village
  const [ew, el] = [min(3.6, D * .42), min(3.4, W * .22)];
  const ez = W * .3;
  const eave = top + rise * (1 - ew / D) - .3;
  const tall = big ? 4.6 : 3;
  far.box(0, eave, ez, ew, tall, el, tint(col, 1.05));
  gableEnds(far, 0, eave + tall, ez, ew, el, .7, tint(col, .95));
  gable(far, 0, eave + tall, ez, ew, el, .7, .25, roof, tint(roof, .55));
  for (const z of [-.45, .45]) far.box(ew / 2 + .3, eave - .6, ez + z, .42, tall + 1.6, .34, tint(STEEL, 1.1)); // legs of the bucket elevators
  far.box(ew / 2 + .3, eave + tall + .9, ez, .7, .6, 1.6, STEEL, { bottom: true });
  panel(near, 0, ez + el / 2 + .04, 0, eave + tall * .55, 1.1, .7, GLASS);
  yield;
  h.sub(0, 0);
  const sides = [[D / 2, W], [W / 2, D], [D / 2, W], [W / 2, D]];
  const [reach, long] = sides[front];
  const door = min(big ? 4.4 : 3.2, long * .4);
  const up = min(top - .7, big ? 4 : 3);
  panel(far, front, reach + .06, 0, 0, door, up, open ? [.12, .11, .1] : tint(col, .62));
  panel(far, front, reach + .1, open ? door * .85 : 0, 0, open ? door * .75 : .08, up, tint(col, .55));
  for (const side of [0, 1, 2, 3]) {
    const [r, l] = sides[side];
    const n = max(1, Math.floor(l / 5));
    if (side !== front && top > 4.4) for (let k = 0; k < n; k++) panel(far, side, r + .06, ((k + .5) / n - .5) * l, top - 1.5, 1.6, .7, GLASS);
    ribs(near, side, r, l, .35, side === front ? min(top - .15, up + .9) : top - (top > 4.4 ? 1.7 : .15), col, seed);
    yield;
  }
  panel(near, front, reach + .13, 0, up, door * 2, .14, STEEL);
  if (open) {
    near.mark(0, .25);
    panel(near, front, reach + .08, 0, .2, door * .8, up * .75, [.34, .28, .18]);
    near.mark();
  }
  const letters = [...sign].length;
  const tallness = min(.85, long * .8 / letters);
  const g = h.sub(0, 0, front * PI / 2);
  // over the door where the wall is high enough, else beside it
  if (top - up > tallness + .35) g.text(sign, 0, reach + .16, letters * tallness * .5, up + (top - up - tallness) / 2 + .1, tallness, [.5, .13, .1]);
  else { const half = min((long - door) / 4 - .2, letters * .26); g.text(sign, -(door + long) / 4, reach + .16, half, top * .55, half * 2 / letters, [.5, .13, .1]); }
  // sacks inside the door
  if (busy) layers(h.sub(...[[-door / 2 - 1.2, D / 2 + .75], [W / 2 + .75, door / 2 + 1.2], [door / 2 + 1.2, -D / 2 - .75], [-W / 2 - .75, -door / 2 - 1.2]][front], front * PI / 2), 0, 0, 0, 1.7, 1, 'rice', 5);
}

/** Cyclone on its stand with the duct from the wall, the husks in a heap under it */
export function* husk({ far, near, seed, drop, solid, f }, { w, d }, env) {
  const full = season(env, f.z) ? 1 : .55;
  const [x, z] = [w * .12, -d * .1];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) far.bar([x + a * .8, -drop, z + b * .8], [x + a * .7, 3.9, z + b * .7], .07, .07, 4, STEEL);
  far.bar([x, 2.6, z], [x, 4, z], .16, .72, 10, tint(STEEL, 1.05));
  far.bar([x, 4, z], [x, 5.5, z], .72, .72, 10, tint(STEEL, 1.12), 1);
  far.bar([x, 5.5, z], [x, 6.1, z], .26, .26, 7, STEEL, 1);
  far.bar([x - .5, 5.1, z], [x - .5, 4.6, -d / 2 - 1.4], .22, .22, 7, STEEL);
  yield;
  const [hw, hd] = [w * .9 * full, d * .8 * full];
  heap(far, x * .5, z + d * .06, hw, hd, 1.9 * full, HUSK, seed, -.04);
  for (let k = 0; k < 10; k++) near.rock((hash(seed, k, 3) - .5) * w * .8, -.02, d * (.3 + .14 * hash(seed, k, 4)), .3, .05, .22, tint(HUSK, 1.05), { seed: k, sides: 6, rows: 1, sunk: .3, smooth: true });
  for (const [a, b] of [[-1, 1], [1, 1]]) near.bar([x + a * .8, .4, z + b * .8], [x - a * .72, 3.6, z + b * .72], .04, .04, 4, STEEL);
  near.bar([x, 2.0, z], [x, 2.6, z], .2, .16, 6, [.35, .42, .5]);
  solid(x, z, 1, 4);
}

/** Steel bins for dried rice in a row, with the catwalk and the elevator that fills them */
export function* bins({ far, near, drop, block }, { w, d, n }) {
  const col = [.78, .8, .8];
  const pitch = (w - 1) / n;
  const r = min(pitch / 2 - .25, d / 2 - .6);
  const y = 9;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * pitch;
    far.bar([x, -drop, 0], [x, .5, 0], r + .15, r + .15, 14, CONCRETE, 1);
    far.bar([x, .5, 0], [x, y, 0], r, r, 14, tint(col, k % 2 ? 1 : .96));
    far.bar([x, y, 0], [x, y + r * .5, 0], r + .1, .4, 14, tint(col, .86), 1);
    for (let q = 1.4; q < y; q += 1.1) near.bar([x, q, 0], [x, q + .06, 0], r + .03, r + .03, 14, tint(col, .86));
    ladder(near, x, r + .1, .3, y);
    panel(near, 0, r + .12, r * .4, .7, .7, 1.1, tint(col, .6));
    yield;
  }
  const up = y + r * .5 + .2;
  const from = -(n - 1) / 2 * pitch;
  far.box(-from / 2 + from / 2, up, 0, (n - 1) * pitch + 1.4, .5, .6, STEEL, { bottom: true });
  far.box(from - r * .2, -drop, -r - .15, .7, drop + up + 1.4, .5, tint(STEEL, 1.08));
  rail(near, [[from, up + .5, .4], [-from, up + .5, .4]], 2.5);
  block(0, 0, n * pitch, 2 * r, y);
}

/** Platform scale, and the sacks that wait there: a few in the year, a wall of them in the harvest */
export function* scales(h, _, env) {
  const many = season(env, h.f.z);
  inspection(h.sub(-1.6, .4));
  yield;
  const n = many ? 3 : 1;
  for (let k = 0; k < n; k++) {
    const u = .75 + k * .98;
    layers(h.sub(u, -.55, PI / 2), 0, 0, 0, 1.6, .9, 'rice', many ? 6 : 2 + h.seed % 3);
    h.sub(0, 0).block(u, -.55, .95, 1.6, many ? 1.1 : .6);
    yield;
  }
}

/** The lorry of a farmer or a shop. It stands along the wall */
export function lorryState(env, z, seed) {
  if (season(env, z)) return 'harvest';
  return env.hour < 8 || env.hour > 18 || hash(seed, 7) < .45 ? 'away' : 'parked';
}

export function* lorry(h, _, env) {
  const state = lorryState(env, h.f.z, h.seed);
  if (state === 'away') return;
  const many = state === 'harvest';
  truck(h.sub(0, 0, PI / 2), { load: many ? 'bags' : hash(h.seed, 8) < .5 ? 'rice' : null });
}
