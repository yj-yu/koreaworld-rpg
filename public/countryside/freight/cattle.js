// A cattle market: pens of steel tube under open roofs, the ring with its benches, the scale and the ramp for the lorries. Cattle stand in it on market days only.
// The animals are those of the pastures, ../animals/beasts.js, in their far form. ESTIMATED: all sizes and how many are brought.
import { hash, tint } from '../../nature/kit.js';
import { DARK as HOOF, UNDER } from '../animals/loft.js';
import { BEASTS, far as beastOf } from '../animals/beasts.js';
import { gable } from '../field/parts.js';
import { CONCRETE, DARK, STEEL, circle } from '../works/parts.js';

const { PI } = Math;
const TUBE = [.5, .58, .56];
const STRAW = [.55, .45, .3];
const HIGH = 1.45;
let hanwoo = null;

/** A Hanwoo, standing. close: seen from close by only */
function beast(h, x, z, turn, seed, close = false) {
  hanwoo ||= beastOf(BEASTS.hanwoo);
  const coat = tint([.6, .38, .2], .84 + .3 * hash(seed, 1, 100));
  const S = h.sub(x, z, turn)[close ? 'near' : 'far'];
  for (let i = 0; i < hanwoo.length; i += 3) {
    const own = hanwoo.slice(i, i + 3);
    const [a, b, c] = own.map(q => q.p);
    const [u, v] = [b, c].map(q => q.map((k, j) => k - a[j]));
    const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const T = face.reduce((s, k, j) => s + k * own[0].n[j], 0) < 0 ? [own[0], own[2], own[1]] : own;
    const col = own[0].colour === HOOF ? [.2, .14, .1] : own[0].colour === UNDER ? tint(coat, 1.2) : coat;
    S.tri(...T.map(q => q.p), col, T.map(q => q.n));
  }
  h.sub(0, 0);
}

/** Tubes from a to b on posts. a, b: [x, z]. inner: a partition, seen from close by only */
function tubes({ far, near, drop }, a, b, inner = false) {
  const posts = inner ? near : far;
  for (const y of inner ? [.8, HIGH] : [.45, .95, HIGH]) (y === HIGH ? posts : near).bar([a[0], y, a[1]], [b[0], y, b[1]], .035, .035, 3, TUBE);
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.6));
  for (let k = 0; k <= n; k++) {
    const [x, z] = [0, 1].map(i => a[i] + (b[i] - a[i]) * k / n);
    posts.bar([x, -drop, z], [x, HIGH + .05, z], .045, .045, 3, TUBE);
  }
}

/** Two rows of pens with the drovers' way between them, all under one roof */
export function* pens(h, { w, d, cells, full }) {
  const { far, near, drop, seed, block } = h;
  const lane = .8;
  far.box(0, -drop, 0, w, drop + .06, d, tint(CONCRETE, .94));
  h.sub(0, 0, PI / 2);
  gable(far, 0, 3.7, 0, d - .5, w - .7, 1.2, .3, [.36, .46, .54], [.5, .53, .54]);
  h.sub(0, 0);
  for (const e of [-1, 1]) for (let k = 0; k <= 2; k++) far.bar([(k / 2 - .5) * (w - .8), -drop, e * (d / 2 - .4)], [(k / 2 - .5) * (w - .8), 3.75, e * (d / 2 - .4)], .09, .09, 5, STEEL);
  yield;
  for (const e of [-1, 1]) {
    const [inner, outer] = [e * lane, e * (d / 2 - .4)];
    for (const z of [inner, outer]) tubes(h, [-w / 2 + .4, z], [w / 2 - .4, z], z === inner);
    for (let k = 0; k <= cells; k++) tubes(h, [(k / cells - .5) * (w - .8), inner], [(k / cells - .5) * (w - .8), outer], k % cells > 0);
    block(0, (inner + outer) / 2, w - .8, Math.abs(outer - inner), HIGH);
    yield;
    for (let k = 0; k < cells; k++) {
      const u = ((k + .5) / cells - .5) * (w - .8);
      const mid = (inner + outer) / 2;
      near.box(u, .06, mid, (w - .8) / cells - .5, .04, 2.6, STRAW);
      near.box(u, .1, outer - e * .4, (w - .8) / cells - .6, .4, .35, tint(CONCRETE, .8), { top: DARK });
      // heads to the trough, the first of a pen to be seen from afar
      for (let q = 0; q < 2; q++) if (hash(seed, k * 4 + q + (e > 0 ? 2 : 0), 101) < full * .28) beast(h, u + (q - .5) * 1.1, mid - e * .1, (e > 0 ? 0 : PI) + (hash(seed, k + q, 102) - .5) * .3, seed + k * 5 + q, q > 0);
    }
    yield;
  }
}

/** The ring where they are led round, sand inside, two steps of benches behind the rail at the back */
export function* ring(h, { w, d, full }) {
  const { far, near, drop, seed } = h;
  const r = Math.min(w, d) / 2 - 1.6;
  const n = 12;
  const P = circle(r, n);
  far.slab(P.slice(0, n), -drop, .05, [.66, .57, .42]);
  for (let k = 0; k < n; k++) {
    if (k === 0) continue; // the way in, at the front
    tubes(h, P[k], P[k + 1]);
    h.solid((P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2, .3, HIGH);
  }
  yield;
  for (const [k, y] of [[0, .45], [1, .85]]) far.box(0, -drop, -d / 2 + 1.05 - k * .55, w * .7, drop + y, .5, tint(CONCRETE, 1.02 - k * .08));
  h.block(0, -d / 2 + .8, w * .7, 1, .85);
  // the auctioneer's desk
  far.box(w / 2 - .8, -drop, d / 2 - 1, 1.2, drop + 1.1, .7, [.46, .36, .26]);
  near.bar([w / 2 - .8, 1.1, d / 2 - 1], [w / 2 - .8, 1.45, d / 2 - .85], .02, .02, 4, DARK);
  if (full) for (let k = 0; k < 3; k++) beast(h, Math.sin(k * 2.1 + 1) * r * .55, Math.cos(k * 2.1 + 1) * r * .55, k * 2.1 + 1 + PI / 2, seed + k);
}

/** Cage on a platform scale, its dial on a post */
export function* scales(h, { w, d, full }) {
  const { far, near, drop } = h;
  far.box(0, -drop, 0, w - .6, drop + .14, d - .8, tint(STEEL, .8));
  for (const z of [-.75, .75]) tubes(h, [-w / 2 + .5, z], [w / 2 - .5, z]);
  h.block(0, 0, w - .8, 1.6, HIGH);
  yield;
  far.bar([w / 2 - .3, -drop, d / 2 - .3], [w / 2 - .3, 1.7, d / 2 - .3], .05, .05, 4, STEEL);
  far.box(w / 2 - .3, 1.5, d / 2 - .3, .5, .5, .16, [.86, .86, .82], { bottom: true });
  near.mark(0, full ? .4 : 0);
  near.box(w / 2 - .3, 1.62, d / 2 - .2, .36, .16, .04, full ? [.86, .24, .16] : DARK, { bottom: true });
  near.mark();
  if (full) beast(h, 0, 0, PI / 2, h.seed);
}

/** Ramp up to the bed of a lorry, at its back end */
export function* ramp(h, { w, d }) {
  const { far, near, drop, block } = h;
  const [a, b, top] = [d / 2, -d / 2, .95];
  const col = tint(CONCRETE, .95);
  const x = w / 2 - .1;
  far.quad([-x, 0, a], [x, 0, a], [x, top, b + 1.2], [-x, top, b + 1.2], col);
  far.box(0, -drop, b + .6, 2 * x, drop + top, 1.2, col);
  for (const e of [-1, 1]) {
    const T = [[e * x, 0, a], [e * x, -drop, b + 1.2], [e * x, top, b + 1.2]];
    far.tri(...(e > 0 ? T : [T[0], T[2], T[1]]), tint(col, .85));
    for (const y of [.6, 1.1]) near.bar([e * x, y, a], [e * x, y + top, b + 1.2], .035, .035, 4, TUBE).bar([e * x, y + top, b + 1.2], [e * x, y + top, b], .035, .035, 4, TUBE);
    for (let k = 0; k <= 3; k++) near.bar([e * x, top * k / 3, a + (b + 1.2 - a) * k / 3], [e * x, top * k / 3 + 1.1, a + (b + 1.2 - a) * k / 3], .04, .04, 4, TUBE);
  }
  for (let k = 1; k < 8; k++) near.box(0, top * k / 8, a + (b + 1.2 - a) * k / 8, 2 * x, .05, .08, tint(col, .7));
  yield;
  block(0, b + .6, w - .2, 1.2, top);
}
