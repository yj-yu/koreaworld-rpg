// Seen over the roofs: gantry crane on its rails, silos, columns of a chemical plant and the pipes on frames between them.
// ESTIMATED: all sizes. A gantry runs on rails, its brakes hold it in a storm (Rules on Occupational Safety and Health Standards, article 140: above 30 m/s); it stands still here.
import { hash, tint } from '../../nature/kit.js';
import { ladder, rail, silo } from '../../countryside/works/parts.js';
import { CONCRETE, DARK, GLASS, PANELS, RUST, STEEL, WHITE, YELLOW, ZINC, pick } from './colours.js';

/** Girder across the yard on two pairs of legs. Rails run along v, laid on the ground */
export function* gantry(h, { span, long, high }, env) {
  const { far, near, f, y, seed } = h;
  const paint = pick([YELLOW, [.62, .36, .16], [.34, .44, .52]], seed, 1);
  const at = (hash(seed, 1, 114) - .5) * (long - 10);
  const ground = (u, v) => env.H(...f.at(u, v)) - y;
  for (const e of [-1, 1]) {
    const n = Math.ceil(long / 8);
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k / n - .5) * long, ((k + 1) / n - .5) * long];
      const u = e * span / 2;
      far.quad([u - .3, ground(u - .3, b) + .09, b], [u + .3, ground(u + .3, b) + .09, b], [u + .3, ground(u + .3, a) + .09, a], [u - .3, ground(u - .3, a) + .09, a], tint(CONCRETE, .8));
      near.quad([u - .05, ground(u, b) + .16, b], [u + .05, ground(u, b) + .16, b], [u + .05, ground(u, a) + .16, a], [u - .05, ground(u, a) + .16, a], STEEL);
    }
    yield;
    // two legs that lean together, a beam with the wheels under them
    const u = e * span / 2;
    const foot = Math.min(...[-3, 0, 3].map(v => ground(u, at + v)));
    far.box(u, foot, at, .5, .75, 7, tint(paint, .8));
    for (const s of [-1, 1]) far.bar([u, foot + .5, at + s * 2.9], [u, high - .6, at + s * 1.1], .26, .3, 4, paint);
    far.box(u, foot + high * .45, at, .22, .25, 3.6, paint, { bottom: true });
    for (const s of [-1, 1]) near.box(u + e * .3, foot + .2, at + s * 2.8, .1, .5, .7, DARK, { bottom: true });
    h.block(u, at, .6, 7, foot + 2);
  }
  for (const s of [-1, 1]) far.box(0, high - .7, at + s * 1.05, span + 2.2, 1.2, .5, paint, { bottom: true });
  yield;
  const trolley = (hash(seed, 2, 115) - .5) * (span - 6);
  far.box(trolley, high + .5, at, 2.2, .9, 2.6, tint(paint, .75), { bottom: true });
  for (const s of [-.25, .25]) far.box(trolley + s, high * .55, at, .05, high * .45, .05, DARK, { bottom: true });
  far.box(trolley, high * .55 - .7, at, .8, .7, .5, tint(YELLOW, .9), { bottom: true });
  far.box(-span / 2 + 1.7, high - 2.9, at + 1.2, 1.4, 1.9, 1.5, WHITE, { bottom: true });
  near.box(-span / 2 + 1.7, high - 2.3, at + 1.2, 1.46, .9, 1.56, GLASS, { bottom: true });
  rail(near, [[-span / 2, high + .5, at + 1.35], [span / 2, high + .5, at + 1.35]], span / 5, YELLOW);
}

/** Steel silos in a row with a bridge over their tops and the elevator at one end */
export function* silos(h, { n, size, high }) {
  const { far, near, drop, seed } = h;
  const skin = pick([ZINC, [.66, .67, .64], [.55, .6, .6]], seed, 2);
  const pitch = 2 * size + .5;
  for (let k = 0; k < n; k++) {
    silo(far, near, (k - (n - 1) / 2) * pitch, 0, size, size * 1.3 + 1, high, drop, skin, n > 3 ? 8 : 10);
    yield;
  }
  if (n < 2) {
    h.block(0, 0, 2 * size, 2 * size, high);
    return;
  }
  const top = high + size * .35 + .1;
  far.box(0, top, 0, (n - 1) * pitch + 1.6, .9, .9, tint(skin, .75), { bottom: true });
  const x = -(n - 1) / 2 * pitch - size + .1;
  far.box(x, -drop, size + .15, .8, drop + top + 1.6, .8, tint(skin, .7));
  far.box(x + size * .5, top + .2, size * .55, .5, .5, size * 1.2, tint(skin, .7), { bottom: true });
  h.block(0, 0, n * pitch, 2 * size, high);
}

/** Columns and a drum on one slab, with platforms, and the pipes from one to the next */
export function* columns(h, { n, high }) {
  const { far, near, drop, seed } = h;
  far.box(0, -drop, 0, n * 4.4 + .8, drop + .3, 5.4, CONCRETE);
  let last = null;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * 4.4;
    const tall = high * (.5 + .5 * hash(seed, k, 116));
    const r = .55 + .5 * hash(seed, k, 117);
    const skin = pick([ZINC, WHITE, [.62, .63, .6]], seed, 10 + k);
    far.bar([x, .3, -.8], [x, 1.6, -.8], r * 1.15, r, 9, tint(CONCRETE, .9));
    far.bar([x, 1.6, -.8], [x, tall, -.8], r, r, 9, skin).bar([x, tall, -.8], [x, tall + r * .6, -.8], r, r * .3, 9, skin, 1);
    for (let y = 5; y < tall - 1; y += 5) {
      far.box(x, y, -.8, 2 * r + 1.5, .1, 2 * r + 1.5, tint(STEEL, .8), { bottom: true });
      if (y < 11) rail(near, [[x - r - .7, y + .1, -.1 + r], [x + r + .7, y + .1, -.1 + r]], 1.6, YELLOW);
    }
    if (k < 2) ladder(near, x, -.8 + r + .12, .4, Math.min(tall, 10));
    far.bar([x + r + .2, .3, -.8], [x + r + .2, tall * .92, -.8], .12, .12, 5, ZINC);
    if (last) far.bar([last.x + last.r + .2, last.y, -.8], [x + r + .2, last.y, -.8], .12, .12, 5, ZINC);
    last = { x, r, y: Math.min(tall * .92, 6.4) };
    yield;
  }
  const w = Math.min(4, n * 2);
  for (const e of [-1, 1]) far.box(e * w * .3, 0, 1.6, .3, 1.3, 1.2, CONCRETE);
  far.bar([-w / 2, 2, 1.6], [w / 2, 2, 1.6], .75, .75, 9, pick(PANELS, seed, 3), 2);
  h.block(0, 0, n * 4.4 + .4, 5, 4);
}

/** Two layers of pipes on frames, high enough that a lorry passes below */
export function* rack(h, { long }) {
  const { far, near, drop, seed } = h;
  const n = Math.max(1, Math.round(long / 7));
  for (let k = 0; k <= n; k++) {
    const u = (k / n - .5) * (long - .4);
    for (const e of [-1, 1]) {
      far.box(u, -drop, e * 2, .28, drop + 6.4, .28, STEEL);
      h.solid(u, e * 2, .3, 6.4);
    }
    for (const y of [4.8, 6.2]) far.box(u, y, 0, .22, .22, 4.3, STEEL, { bottom: true });
  }
  yield;
  for (let i = 0; i < 9; i++) {
    const [y, z, r] = [i < 5 ? 5.02 : 6.42, i < 5 ? (i - 2) * .85 : (i - 6.5) * 1.05, .1 + .16 * hash(seed, i, 118)];
    far.bar([-long / 2, y + r, z], [long / 2, y + r, z], r, r, 6, pick([ZINC, ZINC, WHITE, [.5, .38, .2], [.3, .4, .3], RUST], seed, 20 + i), 2);
  }
  for (let k = 0; k < n; k++) near.bar([((k + .5) / n - .5) * long, 5.05, -2.1], [((k + .5) / n - .5) * long, 5.05, 2.1], .05, .05, 4, STEEL);
}
