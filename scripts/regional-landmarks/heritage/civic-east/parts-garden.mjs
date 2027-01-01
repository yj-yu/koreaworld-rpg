// Clipped trees of office forecourts.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { addStrut } from '../../../lib/honam-kit.mjs';

const { cos, sin } = Math;

/** Yew clipped into tiers: a dome on top of cushions that grow wider towards the ground. */
export function tieredYew(b, x, z, h, r, y = 0, { tiers = 4, hex = 0x3d6330, seed = 1 } = {}) {
  addStrut(b, [x, y - .5, z], [x, y + h * .8, z], .11, 0x5b4838);
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), R = r * (i === tiers - 1 ? .82 : 1 - Math.abs(t - .25) * .28), top = i === tiers - 1;
    addBlob(b, { x: x + cos(i * 2.2 + seed) * r * .08, y: y + h * (top ? .8 : .14 + t * .62), z: z + sin(i * 2.2 + seed) * r * .08, rx: R, ry: h * (top ? .21 : .13), rz: R, hex, jit: .12, seed: seed * 7 + i });
  }
}

/** Pine with a bent trunk carrying separate clipped clouds. */
export function cloudPine(b, x, z, h, y = 0, { hex = 0x456a3a, seed = 1 } = {}) {
  const P = [[0, -.4, 0], [.16, h * .35, .05], [-.1, h * .65, -.08], [.05, h * .92, 0]].map(([u, v, w]) => [x + u * h * .5, y + v, z + w * h]);
  for (let i = 1; i < P.length; i++) addStrut(b, P[i - 1], P[i], h * (.05 - i * .01), 0x6b4d3a);
  [[.3, .5, .1, .24], [-.3, .62, -.05, .22], [.18, .76, -.2, .18], [-.12, .8, .2, .17], [.03, .97, 0, .24]].forEach(([u, v, w, r], i) =>
    addBlob(b, { x: x + u * h, y: y + v * h, z: z + w * h, rx: r * h, ry: r * h * .42, rz: r * h * .9, hex, jit: .16, seed: seed * 11 + i }));
}

/** Round headed broadleaf tree on a forked trunk. */
export function broadTree(b, x, z, h, r, y = 0, { hex = 0x4d6f35, seed = 1 } = {}) {
  const fork = [x + r * .06, y + h * .38, z];
  addStrut(b, [x, y - .8, z], fork, h * .026, 0x5e4c3e);
  [[.45, .62, .2, .62], [-.48, .6, .1, .6], [.05, .66, -.5, .58], [0, .84, .05, .66]].forEach(([u, v, w, s], i) => {
    const P = [x + u * r, y + v * h, z + w * r]; addStrut(b, fork, P, h * .013, 0x5e4c3e);
    addBlob(b, { x: P[0], y: P[1], z: P[2], rx: r * s, ry: h * .2 * (i === 3 ? .9 : 1), rz: r * s, hex, jit: .2, seed: seed * 17 + i });
  });
}
