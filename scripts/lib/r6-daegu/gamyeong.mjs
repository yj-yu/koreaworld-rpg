// Gyeongsang provincial office: Seonhwadang (6 by 4 bays, hip and gable roof,
// double eaves) and Jingcheonggak (8 by 4 bays) behind it to the north west.
import { addBox, addPolyFrustum, createLeveled } from '../leveled-kit.mjs';
import { group, lamp } from './parts.mjs';
import { C, frame, panel, platform, tiledRoof } from './hanok.mjs';

const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * w);

function hall(L, { nx, nz, bx, bz, h, over, rise, plat, stairs, backStairs, open, sign, step, lite }) {
  const { b, d } = L, xs = line(nx, bx), zs = line(nz, bz), X = xs.at(-1), Z = zs.at(-1), y = plat + .55;
  platform(L, -X - 1.1, X + 1.1, -Z - 1.1, Z + 1.1, plat, { stairs, backStairs, w: 2.4 });
  // raised timber floor on short posts
  addBox(b, -X - .12, X + .12, y - .2, y, -Z - .12, Z + .12, 0x8b6a50, 0, { bottom: true });
  addBox(b, -X + .3, X - .3, plat, y - .2, -Z + .3, Z - .3, 0x4c453d, 0, { top: false });
  const top = frame(L, xs, zs, { y0: plat, h: h + .55, lite }), yb = plat + h + .55 - .48;
  // front row is an open gallery, the rooms stand one bay back; the middle bays open to the hall
  const zf = zs[nz - 1];
  for (let i = 0; i < nx; i++) {
    const a = xs[i] + .2, c = xs[i + 1] - .2, mid = open.includes(i);
    if (!mid) panel(L, 0, zf, a, c, y, yb, 1, { lit: i === open[0] - 1 });
    else panel(L, 0, zs[1], a, c, y, yb, 1, { kind: 'door', rows: 4, leaves: lite ? 2 : 3 });
    panel(L, 0, -Z, a, c, y, yb, -1, { kind: i % 2 ? 'wall' : 'door', rows: 4, leaves: 2 });
    addPolyFrustum(b, { cx: xs[i], cz: zf, y0: y, y1: plat + h + .55, r0: .17, r1: .16, sides: 6, hex: C.post, capTop: false });
  }
  for (const s of [-1, 1]) for (let j = 0; j < nz - 1; j++) panel(L, 1, s * X, zs[j] + .2, zs[j + 1] - .2, y, yb, s, { kind: j === 1 ? 'door' : 'wall', rows: 4, leaves: 2 });
  for (const k of [open[0], open.at(-1) + 1]) for (const s of [-1, 1]) panel(L, 1, xs[k], zs[1], zf, y, yb, s, { kind: 'wall' });
  // ceiling under the roof, so the open gallery is not a hole
  b.pushQuad(0, [-X, top - .22, -Z], [X, top - .22, -Z], [X, top - .22, Z], [-X, top - .22, Z], C.under, [0, -1, 0]);
  tiledRoof(L, { X: X + over, Z: Z + over, gx: X - bx * .55, y0: top - .1, y1: top - .1 + rise, wall: [X, Z], top: top - .02, step, raf: lite ? 1.5 : .95 });
  if (sign) { const m = Z + 1.05; b.pushQuad(0, [-1.35, top - .95, m], [1.35, top - .95, m], [1.35, top - .05, m + .22], [-1.35, top - .05, m + .22], 0x2f2f2d, [0, -.2, 1]); for (const [u, v, s, t] of [[-1.45, 1.45, -1.03, -.93], [-1.45, 1.45, -.06, .04]]) addBox(d, u, v, top + s, top + t, m + (s < -.5 ? 0 : .2), m + (s < -.5 ? .07 : .28), C.red); for (const x of [-.85, 0, .85]) d.pushQuad(0, [x - .26, top - .76, m + .06], [x + .26, top - .76, m + .06], [x + .26, top - .26, m + .19], [x - .26, top - .26, m + .19], 0xcfc8b4, [0, -.2, 1]); }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: 0 } });
  group(L, 0, 0, .014, () => hall(L, { nx: 6, nz: 4, bx: 3, bz: 2.95, h: 3.0, over: 1.75, rise: 4.3, plat: .75, stairs: [-6, 0, 6], backStairs: [0], open: [1, 2, 3, 4], sign: true, step: .75 }));
  group(L, -20.65, -27.5, .011, () => hall(L, { nx: 8, nz: 4, bx: 3.05, bz: 3.2, h: 3.0, over: 1.75, rise: 4.5, plat: .75, stairs: [-7.6, 0, 7.6], backStairs: [0], open: [2, 3, 4, 5], step: 1.25, lite: true }), -1.5);
  for (const [x, z] of [[-12, 12], [12, 12], [-8, -16]]) lamp(L, x, z, 2.6, z < 0 ? -1.6 : 0);
  return L;
}
